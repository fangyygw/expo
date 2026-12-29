#include "ExpoSQLite.h"
#include "ExpoCppRegistry.h"
#include "sqlite3.h"
#include <algorithm>
#include <cmath>
#include <cstring>
#include <memory>
#include <mutex>
#include <optional>
#include <string>
#include <vector>

namespace expo_sqlite {
using namespace facebook::jsi;

struct Session;
struct Statement;

struct ChangeRecord {
  std::string databaseName;
  std::string databaseFilePath;
  std::string tableName;
  std::string typeId;
  sqlite3_int64 rowId;
};

struct Database final : HostObject {
  std::mutex mutex;
  std::mutex changesMutex;
  sqlite3 *db = nullptr;
  std::vector<ChangeRecord> changes;
  std::vector<Session *> sessions;
  std::vector<Statement *> statements;
  void cleanup(bool finalizeStatements = true);
  ~Database() override {
    cleanup(true);
    if (db) {
      exsqlite3_close_v2(db);
      db = nullptr;
    }
  }
};
struct Statement final : HostObject {
  std::shared_ptr<Database> owner;
  exsqlite3_stmt *stmt = nullptr;
  bool done = false;
  ~Statement() override {
    if (owner) {
      std::lock_guard<std::mutex> lock(owner->mutex);
      auto &list = owner->statements;
      list.erase(std::remove(list.begin(), list.end(), this), list.end());
      if (stmt) {
        exsqlite3_finalize(stmt);
        stmt = nullptr;
      }
    } else if (stmt) {
      exsqlite3_finalize(stmt);
      stmt = nullptr;
    }
  }
};
struct Session final : HostObject {
  std::shared_ptr<Database> owner;
  exsqlite3_session *session = nullptr;
  ~Session() override {
    if (owner) {
      std::lock_guard<std::mutex> lock(owner->mutex);
      auto &list = owner->sessions;
      list.erase(std::remove(list.begin(), list.end(), this), list.end());
      if (session) {
        exsqlite3session_delete(session);
        session = nullptr;
      }
    } else if (session) {
      exsqlite3session_delete(session);
      session = nullptr;
    }
  }
};

void Database::cleanup(bool finalizeStatements) {
  std::lock_guard<std::mutex> lock(mutex);
  if (db) {
    exsqlite3_update_hook(db, nullptr, nullptr);
  }
  for (auto *holder : sessions) {
    if (holder->session) {
      exsqlite3session_delete(holder->session);
      holder->session = nullptr;
    }
  }
  sessions.clear();
  if (finalizeStatements) {
    for (auto *holder : statements) {
      if (holder->stmt) {
        exsqlite3_finalize(holder->stmt);
        holder->stmt = nullptr;
      }
    }
    statements.clear();
  }
}

template <typename T>
std::shared_ptr<T> handle(Runtime &rt, const Value &input) {
  auto obj = input.asObject(rt);
  if (!obj.isHostObject<T>(rt))
    throw JSError(rt, "Wrong SQLite handle");
  return obj.getHostObject<T>(rt);
}

void check(Runtime &rt, int code, sqlite3 *db = nullptr) {
  if (code != SQLITE_OK)
    throw JSError(rt, db ? exsqlite3_errmsg(db) : exsqlite3_errstr(code));
}

ArrayBuffer bytes(Runtime &rt, const void *data, size_t count) {
  auto buffer = rt.global()
                    .getPropertyAsFunction(rt, "ArrayBuffer")
                    .callAsConstructor(rt, static_cast<double>(count))
                    .asObject(rt)
                    .getArrayBuffer(rt);
  if (count && data)
    std::memcpy(buffer.data(rt), data, count);
  return buffer;
}

struct ByteSpan {
  std::optional<ArrayBuffer> retained;
  uint8_t *data = nullptr;
  size_t size = 0;
};

ByteSpan extractBytes(Runtime &rt, const Value &value) {
  if (!value.isObject()) {
    throw JSError(rt, "Expected ArrayBuffer or ArrayBufferView");
  }
  auto obj = value.asObject(rt);
  if (obj.isArrayBuffer(rt)) {
    auto ab = obj.getArrayBuffer(rt);
    auto *ptr = ab.data(rt);
    const auto len = ab.size(rt);
    return ByteSpan{std::move(ab), len == 0 ? nullptr : ptr, len};
  }
  if (!obj.hasProperty(rt, "buffer") || !obj.hasProperty(rt, "byteLength")) {
    throw JSError(rt, "Expected ArrayBuffer or ArrayBufferView");
  }
  auto bufferVal = obj.getProperty(rt, "buffer");
  if (!bufferVal.isObject()) {
    throw JSError(rt, "ArrayBufferView.buffer must be an ArrayBuffer");
  }
  auto bufferObj = bufferVal.asObject(rt);
  if (!bufferObj.isArrayBuffer(rt)) {
    throw JSError(rt, "ArrayBufferView.buffer must be an ArrayBuffer");
  }
  auto ab = bufferObj.getArrayBuffer(rt);
  size_t byteOffset = 0;
  if (obj.hasProperty(rt, "byteOffset")) {
    auto offVal = obj.getProperty(rt, "byteOffset");
    if (offVal.isNumber()) {
      const double off = offVal.getNumber();
      if (!std::isfinite(off) || off < 0) {
        throw JSError(rt, "Invalid byteOffset");
      }
      byteOffset = static_cast<size_t>(off);
    }
  }
  auto lenVal = obj.getProperty(rt, "byteLength");
  if (!lenVal.isNumber()) {
    throw JSError(rt, "Invalid byteLength");
  }
  const double lenNum = lenVal.getNumber();
  if (!std::isfinite(lenNum) || lenNum < 0) {
    throw JSError(rt, "Invalid byteLength");
  }
  const size_t byteLength = static_cast<size_t>(lenNum);
  const size_t total = ab.size(rt);
  if (byteOffset > total || byteLength > total - byteOffset) {
    throw JSError(rt, "ArrayBufferView bounds out of range");
  }
  auto *base = ab.data(rt);
  return ByteSpan{std::move(ab), byteLength == 0 || !base ? nullptr : base + byteOffset, byteLength};
}

Value next(Runtime &rt, Statement &statement) {
  if (statement.done)
    return Value::null();
  auto stmt = statement.stmt;
  const auto code = exsqlite3_step(stmt);
  if (code == SQLITE_DONE) {
    statement.done = true;
    return Value::null();
  }
  if (code != SQLITE_ROW) {
    const std::string msg = exsqlite3_errmsg(statement.owner->db);
    if ((code & 0xff) == SQLITE_BUSY) {
      exsqlite3_reset(stmt);
    }
    throw JSError(rt, msg);
  }
  Array row(rt, exsqlite3_column_count(stmt));
  for (int i = 0; i < exsqlite3_column_count(stmt); ++i) {
    switch (exsqlite3_column_type(stmt, i)) {
    case SQLITE_NULL:
      row.setValueAtIndex(rt, i, Value::null());
      break;
    case SQLITE_BLOB:
      row.setValueAtIndex(
          rt, i,
          bytes(rt, exsqlite3_column_blob(stmt, i),
                static_cast<size_t>(exsqlite3_column_bytes(stmt, i))));
      break;
    case SQLITE_TEXT: {
      const auto *ptr = exsqlite3_column_text(stmt, i);
      const auto len = exsqlite3_column_bytes(stmt, i);
      row.setValueAtIndex(
          rt, i,
          String::createFromUtf8(
              rt, ptr ? ptr : reinterpret_cast<const uint8_t *>(""),
              static_cast<size_t>(len)));
      break;
    }
    default:
      row.setValueAtIndex(rt, i, exsqlite3_column_double(stmt, i));
    }
  }
  return row;
}

void bind(Runtime &rt, sqlite3 *db, exsqlite3_stmt *stmt, const Value &params,
          bool positional) {
  auto map = params.asObject(rt);
  auto props = map.getPropertyNames(rt);
  for (size_t i = 0; i < props.size(rt); ++i) {
    auto name = props.getValueAtIndex(rt, i).asString(rt);
    auto key = name.utf8(rt);
    int index = 0;
    if (positional) {
      try {
        size_t pos = 0;
        const int parsed = std::stoi(key, &pos);
        if (pos != key.size() || parsed < 0)
          throw JSError(rt, "Invalid bind parameter index");
        index = parsed + 1;
      } catch (const JSError &) {
        throw;
      } catch (...) {
        throw JSError(rt, "Invalid bind parameter index");
      }
    } else {
      index = exsqlite3_bind_parameter_index(stmt, key.c_str());
      if (index <= 0)
        continue;
    }
    auto value = map.getProperty(rt, name);
    int rc;
    if (value.isNull() || value.isUndefined())
      rc = exsqlite3_bind_null(stmt, index);
    else if (value.isBool())
      rc = exsqlite3_bind_int(stmt, index, value.getBool());
    else if (value.isNumber()) {
      double n = value.getNumber();
      rc =
          std::trunc(n) == n && std::abs(n) <= 9007199254740991.0
              ? exsqlite3_bind_int64(stmt, index, static_cast<sqlite3_int64>(n))
              : exsqlite3_bind_double(stmt, index, n);
    } else if (value.isString()) {
      auto text = value.asString(rt).utf8(rt);
      rc = exsqlite3_bind_text(stmt, index, text.data(),
                               static_cast<int>(text.size()), SQLITE_TRANSIENT);
    } else {
      auto data = extractBytes(rt, value);
      rc = data.size == 0
               ? exsqlite3_bind_zeroblob(stmt, index, 0)
               : exsqlite3_bind_blob64(stmt, index, data.data,
                                       data.size, SQLITE_TRANSIENT);
    }
    check(rt, rc, db);
  }
}

Value invokeJsi(Runtime &rt, const Value *argv, size_t count) {
  if (count != 2)
    throw JSError(rt, "Expected SQLite operation and arguments");
  const auto op = argv[0].asString(rt).utf8(rt);
  auto args = argv[1].asObject(rt).asArray(rt);
  auto arg = [&](size_t i) { return args.getValueAtIndex(rt, i); };
  auto text = [&](size_t i) { return arg(i).asString(rt).utf8(rt); };
  if (op == "open") {
    auto owner = std::make_shared<Database>();
    auto path = text(0);
    check(rt,
          exsqlite3_open_v2(path.c_str(), &owner->db,
                            SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE |
                                SQLITE_OPEN_FULLMUTEX | SQLITE_OPEN_NOFOLLOW,
                            nullptr));
    if (arg(1).isObject()) {
      auto input = extractBytes(rt, arg(1));
      const auto n = input.size;
      auto ptr = static_cast<unsigned char *>(exsqlite3_malloc64(n));
      if (!ptr || !n) {
        exsqlite3_free(ptr);
        throw JSError(rt, "Invalid SQLite data");
      }
      std::memcpy(ptr, input.data, n);
      check(rt,
            exsqlite3_deserialize(owner->db, "main", ptr, n, n,
                                  SQLITE_DESERIALIZE_FREEONCLOSE |
                                      SQLITE_DESERIALIZE_RESIZEABLE),
            owner->db);
    }
    if (arg(2).getBool()) {
      exsqlite3_update_hook(
          owner->db,
          [](void *data, int action, const char *db, const char *table,
             sqlite3_int64 id) {
            auto *owner = static_cast<Database *>(data);
            const char *filePath =
                owner->db && db ? exsqlite3_db_filename(owner->db, db) : nullptr;
            std::string typeId = "unknown";
            switch (action) {
            case SQLITE_INSERT:
              typeId = "insert";
              break;
            case SQLITE_UPDATE:
              typeId = "update";
              break;
            case SQLITE_DELETE:
              typeId = "delete";
              break;
            default:
              break;
            }
            std::lock_guard<std::mutex> lock(owner->changesMutex);
            owner->changes.push_back(ChangeRecord{
                db ? db : "",
                filePath ? filePath : "",
                table ? table : "",
                std::move(typeId),
                id,
            });
          },
          owner.get());
    }
    return Object::createFromHostObject(rt, owner);
  }
  auto owner = handle<Database>(rt, arg(0));
  sqlite3 *db = owner->db;
  if (!db)
    throw JSError(rt, "Database is closed");
  if (op == "close") {
    const bool finalizeUnused =
        args.size(rt) < 2 || !arg(1).isBool() || arg(1).getBool();
    if (!finalizeUnused) {
      std::lock_guard<std::mutex> lock(owner->mutex);
      if (!owner->statements.empty()) {
        throw JSError(rt, "unable to close due to unfinalized statements or unfinished backups");
      }
    }
    owner->cleanup(finalizeUnused);
    std::lock_guard<std::mutex> lock(owner->mutex);
    const int rc =
        finalizeUnused ? exsqlite3_close_v2(db) : exsqlite3_close(db);
    if (rc == SQLITE_BUSY) {
      throw JSError(rt, "unable to close due to unfinalized statements or unfinished backups");
    }
    check(rt, rc, db);
    owner->db = nullptr;
    return Value::undefined();
  }
  if (op == "changes") {
    std::vector<ChangeRecord> snapshot;
    {
      std::lock_guard<std::mutex> lock(owner->changesMutex);
      snapshot.swap(owner->changes);
    }
    Array all(rt, snapshot.size());
    size_t index = 0;
    for (const auto &change : snapshot) {
      Object obj(rt);
      obj.setProperty(rt, "databaseName",
                      String::createFromUtf8(rt, change.databaseName));
      obj.setProperty(rt, "databaseFilePath",
                      String::createFromUtf8(rt, change.databaseFilePath));
      obj.setProperty(rt, "tableName",
                      String::createFromUtf8(rt, change.tableName));
      obj.setProperty(rt, "typeId", String::createFromUtf8(rt, change.typeId));
      obj.setProperty(rt, "rowId", static_cast<double>(change.rowId));
      all.setValueAtIndex(rt, index++, std::move(obj));
    }
    return all;
  }
  if (op == "transaction")
    return Value(!exsqlite3_get_autocommit(db));
  if (op == "exec") {
    check(rt, exsqlite3_exec(db, text(1).c_str(), nullptr, nullptr, nullptr),
          db);
    return Value::undefined();
  }
  if (op == "loadExtension") {
    if (args.size(rt) < 2 || !arg(1).isString())
      throw JSError(rt, "Invalid extension library path");
    const auto libPath = text(1);
    std::string entryPoint;
    if (args.size(rt) > 2 && arg(2).isString()) {
      entryPoint = text(2);
    }
    const char *entryProc = !entryPoint.empty() ? entryPoint.c_str() : nullptr;
    check(rt, exsqlite3_enable_load_extension(db, 1), db);
    char *error = nullptr;
    const int rc =
        exsqlite3_load_extension(db, libPath.c_str(), entryProc, &error);
    if (rc != SQLITE_OK) {
      if (error) {
        std::string message(error);
        exsqlite3_free(error);
        throw JSError(rt, message);
      }
      check(rt, rc, db);
    }
    if (error) {
      exsqlite3_free(error);
    }
    return Value::undefined();
  }
  if (op == "serialize") {
    sqlite3_int64 n = 0;
    std::unique_ptr<unsigned char, decltype(&exsqlite3_free)> data(
        exsqlite3_serialize(db, text(1).c_str(), &n, 0), exsqlite3_free);
    if (!data || n < 0)
      throw JSError(rt, "Could not serialize database");
    return bytes(rt, data.get(), n);
  }
  if (op == "backup") {
    const auto from = handle<Database>(rt, arg(2));
    if (!from->db)
      throw JSError(rt, "Source is closed");
    auto backup =
        exsqlite3_backup_init(db, text(1).c_str(), from->db, text(3).c_str());
    if (!backup)
      throw JSError(rt, exsqlite3_errmsg(db));
    int result = exsqlite3_backup_step(backup, -1);
    int finish = exsqlite3_backup_finish(backup);
    if (result != SQLITE_DONE)
      check(rt, result, db);
    check(rt, finish, db);
    return Value::undefined();
  }
  if (op == "prepare") {
    auto st = std::make_shared<Statement>();
    st->owner = owner;
    check(rt, exsqlite3_prepare_v2(db, text(1).c_str(), -1, &st->stmt, nullptr),
          db);
    if (!st->stmt)
      throw JSError(rt, "Empty statement");
    {
      std::lock_guard<std::mutex> lock(owner->mutex);
      owner->statements.push_back(st.get());
    }
    return Object::createFromHostObject(rt, st);
  }
  if (op == "session") {
    auto holder = std::make_shared<Session>();
    holder->owner = owner;
    check(rt, exsqlite3session_create(db, text(1).c_str(), &holder->session),
          db);
    {
      std::lock_guard<std::mutex> lock(owner->mutex);
      owner->sessions.push_back(holder.get());
    }
    return Object::createFromHostObject(rt, holder);
  }
  if (op.rfind("session.", 0) == 0) {
    auto holder = handle<Session>(rt, arg(1));
    exsqlite3_session *session = nullptr;
    {
      std::lock_guard<std::mutex> lock(owner->mutex);
      if (!holder->session || holder->owner != owner)
        throw JSError(rt, "Invalid session");
      session = holder->session;
      if (op == "session.close") {
        auto &list = owner->sessions;
        list.erase(std::remove(list.begin(), list.end(), holder.get()),
                   list.end());
        exsqlite3session_delete(session);
        holder->session = nullptr;
        return Value::undefined();
      }
    }
    if (op == "session.attach")
      check(rt, exsqlite3session_attach(
                    session, arg(2).isNull() ? nullptr : text(2).c_str()),
            db);
    else if (op == "session.enable")
      exsqlite3session_enable(session, arg(2).getBool());
    else {
      int n = 0;
      void *data = nullptr;
      if (op == "session.invert" || op == "session.apply") {
        auto input = extractBytes(rt, arg(2));
        if (op == "session.apply") {
          check(rt, exsqlite3changeset_apply(
                        db, static_cast<int>(input.size), input.data, nullptr,
                        [](void *, int conflict, exsqlite3_changeset_iter *) {
                          if (conflict == SQLITE_CHANGESET_DATA ||
                              conflict == SQLITE_CHANGESET_CONFLICT) {
                            return SQLITE_CHANGESET_REPLACE;
                          }
                          return SQLITE_CHANGESET_ABORT;
                        },
                        nullptr),
                db);
          return Value::undefined();
        }
        check(rt, exsqlite3changeset_invert(static_cast<int>(input.size), input.data, &n,
                                            &data));
      } else
        check(rt, exsqlite3session_changeset(session, &n, &data), db);
      std::unique_ptr<void, decltype(&exsqlite3_free)> guard(data,
                                                             exsqlite3_free);
      return bytes(rt, data, n);
    }
    return Value::undefined();
  }
  auto st = handle<Statement>(rt, arg(1));
  exsqlite3_stmt *stmt = nullptr;
  {
    std::lock_guard<std::mutex> lock(owner->mutex);
    if (st->owner != owner || !st->stmt)
      throw JSError(rt, "Invalid SQLite statement");
    stmt = st->stmt;
    if (op == "finalize") {
      auto &list = owner->statements;
      list.erase(std::remove(list.begin(), list.end(), st.get()), list.end());
      int rc = exsqlite3_finalize(stmt);
      st->stmt = nullptr;
      check(rt, rc, db);
      return Value::undefined();
    }
  }
  if (op == "columns") {
    Array names(rt, exsqlite3_column_count(stmt));
    for (int i = 0; i < exsqlite3_column_count(stmt); ++i) {
      const char *col = exsqlite3_column_name(stmt, i);
      names.setValueAtIndex(rt, i, String::createFromUtf8(rt, col ? col : ""));
    }
    return names;
  }
  if (op == "reset") {
    st->done = false;
    check(rt, exsqlite3_reset(stmt), db);
  } else if (op == "run") {
    exsqlite3_reset(stmt);
    exsqlite3_clear_bindings(stmt);
    st->done = false;
    bind(rt, db, stmt, arg(2), arg(4).getBool());
    bind(rt, db, stmt, arg(3), arg(4).getBool());
    Object result(rt);
    auto row = next(rt, *st);
    if (row.isNull())
      row = Array(rt, 0);
    result.setProperty(rt, "firstRowValues", std::move(row));
    result.setProperty(rt, "changes", exsqlite3_changes(db));
    result.setProperty(rt, "lastInsertRowId",
                       static_cast<double>(exsqlite3_last_insert_rowid(db)));
    return result;
  } else if (op == "next")
    return next(rt, *st);
  else if (op == "all") {
    std::vector<Value> rows;
    while (true) {
      auto row = next(rt, *st);
      if (row.isNull())
        break;
      rows.push_back(std::move(row));
    }
    Array out(rt, rows.size());
    for (size_t i = 0; i < rows.size(); ++i) {
      out.setValueAtIndex(rt, i, std::move(rows[i]));
    }
    return out;
  } else
    throw JSError(rt, "Unsupported SQLite operation");
  return Value::undefined();
}

__attribute__((used)) static const expo_harmony::AutoRegisterCppRuntimeInstaller
    g_registerExpoSqlite([](Runtime &rt) {
      auto expoVal = rt.global().getProperty(rt, "expo");
      if (!expoVal.isObject()) {
        return;
      }
      auto expoObj = expoVal.asObject(rt);
      expoObj.setProperty(
          rt,
          "__sqliteInvoke",
          Function::createFromHostFunction(
              rt,
              PropNameID::forAscii(rt, "__sqliteInvoke"),
              2,
              [](Runtime &callRt, const Value &, const Value *argv,
                 size_t count) -> Value {
                return invokeJsi(callRt, argv, count);
              }));
    });

} // namespace expo_sqlite
