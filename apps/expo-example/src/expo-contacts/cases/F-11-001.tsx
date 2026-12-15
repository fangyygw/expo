import { Contact, requestPermissionsAsync } from 'expo-contacts';
import { DataCase } from '../../validation/dataCases';
import { uuid } from 'expo-modules-core';
export default function CheckContact() {
  return (
    <DataCase
      name="联系人字段往返"
      detail="写入随机命名的临时联系人和保留域名邮箱。修改地址并删除电话号码，核对其他字段仍然存在。"
      request={requestPermissionsAsync}
      execute={async (note) => {
        const name = 'ExpoTest' + uuid.v4().slice(0, 8);
        const test = await Contact.create({
          givenName: name,
          company: 'Expo',
          phones: [{ number: '5550100' }],
          emails: [{ address: 'test@example.invalid' }],
        });
        note('已创建 ' + name);
        try {
          if ((await test.getGivenName()) !== name) throw new Error('无法通过返回的 ID 查回记录');
          const phone = (await test.getPhones())[0];
          if (!phone) throw new Error('电话号码未写入');
          await test.setNote('SDK 57');
          const key = await test.addAddress({ city: '南京', street: '示例路' });
          const address = (await test.getAddresses()).find((x) => x.id === key);
          if (!address) throw new Error('地址未写入');
          await test.updateAddress({ ...address, city: '苏州' });
          await test.deletePhone(phone);
          if (
            (await test.getPhones()).length ||
            (await test.getAddresses())[0]?.city !== '苏州' ||
            (await test.getCompany()) !== 'Expo' ||
            (await test.getNote()) !== 'SDK 57' ||
            (await test.getEmails())[0]?.address !== 'test@example.invalid'
          )
            throw new Error('单字段更新未保留其他数据');
          note('地址已修改，电话已移除，公司、备注、邮箱保留');
        } finally {
          await test.delete();
          note('已删除本次测试联系人');
        }
        return '创建、指定字段更新、回读和删除均已完成。';
      }}
    />
  );
}
