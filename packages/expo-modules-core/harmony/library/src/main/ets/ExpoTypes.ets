import { requireBytes } from './ExpoArgs';
import { ExpoError, SharedObject } from './SharedObject';

export interface ExpoTypeConverter<T> {
  convert(raw: Object | null | undefined, path: string): T;
}

class StringConverter implements ExpoTypeConverter<string> {
  public convert(raw: Object | null | undefined, path: string): string {
    if (typeof raw !== 'string') {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected string at ' + path);
    }
    return raw as string;
  }
}

class NumberConverter implements ExpoTypeConverter<number> {
  public convert(raw: Object | null | undefined, path: string): number {
    if (typeof raw !== 'number' || !Number.isFinite(raw as number)) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected finite number at ' + path);
    }
    return raw as number;
  }
}

class IntConverter implements ExpoTypeConverter<number> {
  public convert(raw: Object | null | undefined, path: string): number {
    if (typeof raw !== 'number' || !Number.isSafeInteger(raw as number)) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected safe integer at ' + path);
    }
    return raw as number;
  }
}

class BooleanConverter implements ExpoTypeConverter<boolean> {
  public convert(raw: Object | null | undefined, path: string): boolean {
    if (typeof raw !== 'boolean') {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected boolean at ' + path);
    }
    return raw as boolean;
  }
}

class BytesConverter implements ExpoTypeConverter<Uint8Array> {
  public convert(raw: Object | null | undefined, path: string): Uint8Array {
    if (raw === null || raw === undefined) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Missing binary buffer at ' + path);
    }
    return requireBytes([raw], 0, path);
  }
}

export const StringType: ExpoTypeConverter<string> = new StringConverter();
export const NumberType: ExpoTypeConverter<number> = new NumberConverter();
export const IntType: ExpoTypeConverter<number> = new IntConverter();
export const BooleanType: ExpoTypeConverter<boolean> = new BooleanConverter();
export const BytesType: ExpoTypeConverter<Uint8Array> = new BytesConverter();

class ArrayConverter<T> implements ExpoTypeConverter<T[]> {
  private item: ExpoTypeConverter<T>;

  constructor(item: ExpoTypeConverter<T>) {
    this.item = item;
  }

  public convert(raw: Object | null | undefined, path: string): T[] {
    if (!Array.isArray(raw)) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected array at ' + path);
    }
    const source = raw as Object[];
    const result: T[] = [];
    for (let i = 0; i < source.length; i++) {
      result.push(this.item.convert(source[i], path + '[' + String(i) + ']'));
    }
    return result;
  }
}

export function ArrayType<T>(item: ExpoTypeConverter<T>): ExpoTypeConverter<T[]> {
  return new ArrayConverter<T>(item);
}

class OptionalConverter<T> implements ExpoTypeConverter<T> {
  private inner: ExpoTypeConverter<T>;
  private fallback: T;

  constructor(inner: ExpoTypeConverter<T>, fallback: T) {
    this.inner = inner;
    this.fallback = fallback;
  }

  public convert(raw: Object | null | undefined, path: string): T {
    if (raw === null || raw === undefined) {
      return this.fallback;
    }
    return this.inner.convert(raw, path);
  }
}

export function OptionalType<T>(inner: ExpoTypeConverter<T>, fallback: T): ExpoTypeConverter<T> {
  return new OptionalConverter<T>(inner, fallback);
}

class NullableConverter<T> implements ExpoTypeConverter<T | null> {
  private inner: ExpoTypeConverter<T>;

  constructor(inner: ExpoTypeConverter<T>) {
    this.inner = inner;
  }

  public convert(raw: Object | null | undefined, path: string): T | null {
    if (raw === null || raw === undefined) {
      return null;
    }
    return this.inner.convert(raw, path);
  }
}

export function NullableType<T>(inner: ExpoTypeConverter<T>): ExpoTypeConverter<T | null> {
  return new NullableConverter<T>(inner);
}

class RecordMapConverter<T> implements ExpoTypeConverter<Record<string, T>> {
  private valueConverter: ExpoTypeConverter<T>;

  constructor(valueConverter: ExpoTypeConverter<T>) {
    this.valueConverter = valueConverter;
  }

  public convert(raw: Object | null | undefined, path: string): Record<string, T> {
    if (raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected object record at ' + path);
    }
    const source = raw as Record<string, Object>;
    const result: Record<string, T> = {};
    const keys = Object.keys(source);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      result[key] = this.valueConverter.convert(source[key], path + '.' + key);
    }
    return result;
  }
}

export function RecordMapType<T>(value: ExpoTypeConverter<T>): ExpoTypeConverter<Record<string, T>> {
  return new RecordMapConverter<T>(value);
}

class SharedObjectConverter<T extends SharedObject> implements ExpoTypeConverter<T> {
  private check: (value: Object) => boolean;
  private label: string;

  constructor(check: (value: Object) => boolean, label: string) {
    this.check = check;
    this.label = label;
  }

  public convert(raw: Object | null | undefined, path: string): T {
    if (raw === null || raw === undefined || !(raw instanceof SharedObject) || !this.check(raw)) {
      throw new ExpoError(
        'ERR_INVALID_ARGUMENT',
        'Expected ' + this.label + ' shared object at ' + path
      );
    }
    return raw as T;
  }
}

export function SharedObjectType<T extends SharedObject>(
  check: (value: Object) => boolean,
  label: string
): ExpoTypeConverter<T> {
  return new SharedObjectConverter<T>(check, label);
}

export class Either<A, B> {
  private index: number;
  private firstValue: A | null;
  private secondValue: B | null;

  constructor(index: number, firstValue: A | null, secondValue: B | null) {
    this.index = index;
    this.firstValue = firstValue;
    this.secondValue = secondValue;
  }

  public isFirst(): boolean {
    return this.index === 0;
  }

  public isSecond(): boolean {
    return this.index === 1;
  }

  public first(): A {
    if (this.index !== 0) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Either does not hold the first type');
    }
    return this.firstValue as A;
  }

  public second(): B {
    if (this.index !== 1) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Either does not hold the second type');
    }
    return this.secondValue as B;
  }
}

class EitherConverter<A, B> implements ExpoTypeConverter<Either<A, B>> {
  private firstConv: ExpoTypeConverter<A>;
  private secondConv: ExpoTypeConverter<B>;

  constructor(firstConv: ExpoTypeConverter<A>, secondConv: ExpoTypeConverter<B>) {
    this.firstConv = firstConv;
    this.secondConv = secondConv;
  }

  public convert(raw: Object | null | undefined, path: string): Either<A, B> {
    try {
      const value = this.firstConv.convert(raw, path);
      return new Either<A, B>(0, value, null);
    } catch (_firstErr) {
      try {
        const value = this.secondConv.convert(raw, path);
        return new Either<A, B>(1, null, value);
      } catch (_secondErr) {
        throw new ExpoError(
          'ERR_INVALID_ARGUMENT',
          'Value at ' + path + ' does not match either expected type'
        );
      }
    }
  }
}

export function EitherType<A, B>(
  firstConv: ExpoTypeConverter<A>,
  secondConv: ExpoTypeConverter<B>
): ExpoTypeConverter<Either<A, B>> {
  return new EitherConverter<A, B>(firstConv, secondConv);
}

export class EitherOfThree<A, B, C> {
  private index: number;
  private firstValue: A | null;
  private secondValue: B | null;
  private thirdValue: C | null;

  constructor(index: number, firstValue: A | null, secondValue: B | null, thirdValue: C | null) {
    this.index = index;
    this.firstValue = firstValue;
    this.secondValue = secondValue;
    this.thirdValue = thirdValue;
  }

  public isFirst(): boolean {
    return this.index === 0;
  }

  public isSecond(): boolean {
    return this.index === 1;
  }

  public isThird(): boolean {
    return this.index === 2;
  }

  public first(): A {
    if (this.index !== 0) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'EitherOfThree does not hold the first type');
    }
    return this.firstValue as A;
  }

  public second(): B {
    if (this.index !== 1) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'EitherOfThree does not hold the second type');
    }
    return this.secondValue as B;
  }

  public third(): C {
    if (this.index !== 2) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'EitherOfThree does not hold the third type');
    }
    return this.thirdValue as C;
  }
}

class EitherOfThreeConverter<A, B, C> implements ExpoTypeConverter<EitherOfThree<A, B, C>> {
  private firstConv: ExpoTypeConverter<A>;
  private secondConv: ExpoTypeConverter<B>;
  private thirdConv: ExpoTypeConverter<C>;

  constructor(
    firstConv: ExpoTypeConverter<A>,
    secondConv: ExpoTypeConverter<B>,
    thirdConv: ExpoTypeConverter<C>
  ) {
    this.firstConv = firstConv;
    this.secondConv = secondConv;
    this.thirdConv = thirdConv;
  }

  public convert(raw: Object | null | undefined, path: string): EitherOfThree<A, B, C> {
    try {
      const value = this.firstConv.convert(raw, path);
      return new EitherOfThree<A, B, C>(0, value, null, null);
    } catch (_firstErr) {
      try {
        const value = this.secondConv.convert(raw, path);
        return new EitherOfThree<A, B, C>(1, null, value, null);
      } catch (_secondErr) {
        try {
          const value = this.thirdConv.convert(raw, path);
          return new EitherOfThree<A, B, C>(2, null, null, value);
        } catch (_thirdErr) {
          throw new ExpoError(
            'ERR_INVALID_ARGUMENT',
            'Value at ' + path + ' does not match any of the three expected types'
          );
        }
      }
    }
  }
}

export function EitherOfThreeType<A, B, C>(
  firstConv: ExpoTypeConverter<A>,
  secondConv: ExpoTypeConverter<B>,
  thirdConv: ExpoTypeConverter<C>
): ExpoTypeConverter<EitherOfThree<A, B, C>> {
  return new EitherOfThreeConverter<A, B, C>(firstConv, secondConv, thirdConv);
}

class EnumerableConverter<T> implements ExpoTypeConverter<T> {
  private name: string;
  private entries: Map<string, T>;

  constructor(name: string, entries: Map<string, T>) {
    this.name = name;
    this.entries = entries;
  }

  public convert(raw: Object | null | undefined, path: string): T {
    if (typeof raw !== 'string') {
      throw new ExpoError(
        'ERR_INVALID_ARGUMENT',
        'Expected string enum ' + this.name + ' at ' + path
      );
    }
    const key = raw as string;
    const mapped = this.entries.get(key);
    if (mapped === undefined) {
      throw new ExpoError(
        'ERR_INVALID_ARGUMENT',
        'Invalid enum value "' + key + '" for ' + this.name + ' at ' + path
      );
    }
    return mapped;
  }
}

export function EnumerableType<T>(name: string, entries: Map<string, T>): ExpoTypeConverter<T> {
  return new EnumerableConverter<T>(name, entries);
}

class NumericEnumerableConverter<T> implements ExpoTypeConverter<T> {
  private name: string;
  private entries: Map<number, T>;

  constructor(name: string, entries: Map<number, T>) {
    this.name = name;
    this.entries = entries;
  }

  public convert(raw: Object | null | undefined, path: string): T {
    if (typeof raw !== 'number' || !Number.isFinite(raw as number)) {
      throw new ExpoError(
        'ERR_INVALID_ARGUMENT',
        'Expected numeric enum ' + this.name + ' at ' + path
      );
    }
    const key = raw as number;
    const mapped = this.entries.get(key);
    if (mapped === undefined) {
      throw new ExpoError(
        'ERR_INVALID_ARGUMENT',
        'Invalid numeric enum value ' + String(key) + ' for ' + this.name + ' at ' + path
      );
    }
    return mapped;
  }
}

export function NumericEnumerableType<T>(
  name: string,
  entries: Map<number, T>
): ExpoTypeConverter<T> {
  return new NumericEnumerableConverter<T>(name, entries);
}

type FieldApplier<T> = (
  target: T,
  raw: Object | null | undefined,
  hasValue: boolean,
  path: string
) => void;

export class RecordSchema<T> implements ExpoTypeConverter<T> {
  private factory: () => T;
  private keys: string[] = [];
  private appliers: Array<FieldApplier<T>> = [];

  constructor(factory: () => T) {
    this.factory = factory;
  }

  public field<V>(
    key: string,
    converter: ExpoTypeConverter<V>,
    apply: (target: T, value: V) => void,
    required: boolean = false
  ): RecordSchema<T> {
    this.keys.push(key);
    this.appliers.push((target: T, raw: Object | null | undefined, hasValue: boolean, path: string) => {
      if (!hasValue || raw === undefined) {
        if (required) {
          throw new ExpoError('ERR_INVALID_ARGUMENT', 'Missing required field ' + path + '.' + key);
        }
        return;
      }
      const converted = converter.convert(raw, path + '.' + key);
      apply(target, converted);
    });
    return this;
  }

  public convert(raw: Object | null | undefined, path: string): T {
    if (raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected record object at ' + path);
    }
    const source = raw as Record<string, Object>;
    const presentKeys = new Set<string>(Object.keys(source));
    const target = this.factory();
    for (let i = 0; i < this.appliers.length; i++) {
      const key = this.keys[i];
      const hasValue = presentKeys.has(key);
      this.appliers[i](target, hasValue ? source[key] : undefined, hasValue, path);
    }
    return target;
  }
}
