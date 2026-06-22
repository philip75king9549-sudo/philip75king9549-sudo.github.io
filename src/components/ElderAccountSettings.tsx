import { useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  KeyRound,
  Phone,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users
} from 'lucide-react';
import { User } from '../types';
import { DbHelper } from '../lib/db';
import ElderScreenShell from './ElderScreenShell';

interface ElderAccountSettingsProps {
  user: User;
  onBack: () => void;
  onSaved?: (user: User) => void;
  mode?: 'standalone' | 'embedded';
}

const PROFILE_KEY = 'ansheng_demo_elder_profile';

export default function ElderAccountSettings({
  user,
  onBack,
  onSaved,
  mode
}: ElderAccountSettingsProps) {
  const storedProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null') as User | null;
    } catch {
      return null;
    }
  })();

  const [name, setName] = useState(storedProfile?.name || user.name);
  const [phone, setPhone] = useState(storedProfile?.phone || user.phone);
  const [avatar, setAvatar] = useState(storedProfile?.avatar || user.avatar);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [loginProtection, setLoginProtection] = useState(
    () => localStorage.getItem('ansheng_elder_login_protection') !== 'false'
  );
  const [familyRecovery, setFamilyRecovery] = useState(
    () => localStorage.getItem('ansheng_elder_family_recovery') !== 'false'
  );

  const handleSave = async () => {
    if (!name.trim()) {
      alert('请输入姓名');
      return;
    }
    if (!/^1\d{10}$/.test(phone.replace(/\s+/g, ''))) {
      alert('请输入正确的 11 位手机号码');
      return;
    }

    const nextUser: User = {
      ...user,
      name: name.trim(),
      phone: phone.replace(/\s+/g, ''),
      avatar
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(nextUser));
    localStorage.setItem('ansheng_elder_login_protection', String(loginProtection));
    localStorage.setItem('ansheng_elder_family_recovery', String(familyRecovery));
    await DbHelper.saveUser(nextUser);
    onSaved?.(nextUser);
    alert('账号设置已保存');
    onBack();
  };

  return (
    <ElderScreenShell
      mode={mode}
      header={
        <header className="flex items-center w-full px-6 h-16 bg-white border-b border-surface-container-high">
          <button
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-start text-[#006a65] active:scale-95"
            aria-label="返回设置"
          >
            <ArrowLeft className="w-7 h-7" />
          </button>
          <h1 className="flex-1 text-center pr-10 text-xl font-bold text-[#006a65]">账号设置</h1>
        </header>
      }
    >
      <div className="px-6 py-5 space-y-5">
        <section className="bg-white rounded-3xl p-5 border border-[#ede1d0]/60 shadow-sm space-y-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="w-20 h-20 rounded-full relative overflow-hidden border-3 border-emerald-100 shadow-sm shrink-0 active:scale-95"
              aria-label="更换老人头像"
            >
              <img src={avatar} alt="老人头像" className="w-full h-full object-cover" />
              <span className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#006a65] text-white flex items-center justify-center border-2 border-white">
                <Camera className="w-4 h-4" />
              </span>
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (file.size > 2 * 1024 * 1024) {
                  alert('请选择小于 2MB 的图片');
                  event.target.value = '';
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => setAvatar(String(reader.result));
                reader.readAsDataURL(file);
              }}
            />
            <div>
              <h2 className="text-lg font-bold">个人资料</h2>
              <p className="text-xs text-gray-500 mt-0.5">点击头像即可从相册更换</p>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold text-gray-600">姓名</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={12}
              className="w-full h-13 px-4 rounded-2xl bg-[#fffaf6] border border-[#ede1d0] text-base outline-none focus:border-[#006a65]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold text-gray-600">登录手机号</span>
            <div className="h-13 px-4 rounded-2xl bg-[#fffaf6] border border-[#ede1d0] flex items-center gap-3">
              <Phone className="w-5 h-5 text-[#006a65]" />
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="numeric"
                maxLength={11}
                className="flex-1 bg-transparent text-base outline-none"
              />
            </div>
          </label>
        </section>

        <section className="bg-white rounded-3xl p-5 border border-[#ede1d0]/60 shadow-sm space-y-1">
          <SettingSwitch
            icon={<ShieldCheck className="w-5 h-5" />}
            title="登录保护"
            description="在新设备登录时需要短信确认"
            checked={loginProtection}
            onChange={setLoginProtection}
          />
          <SettingSwitch
            icon={<Users className="w-5 h-5" />}
            title="家人协助找回账号"
            description="忘记密码时由主要守护人协助验证"
            checked={familyRecovery}
            onChange={setFamilyRecovery}
          />
        </section>

        <section className="bg-emerald-50/70 rounded-3xl p-5 border border-emerald-100 space-y-3">
          <div className="flex items-center gap-3">
            <Smartphone className="w-6 h-6 text-[#006a65]" />
            <div>
              <h3 className="text-base font-bold text-emerald-950">当前设备</h3>
              <p className="text-sm text-emerald-800 mt-0.5">长辈安声端 · 已通过安全认证</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
            <KeyRound className="w-4 h-4" />
            家庭邀请码：AS-8362
          </div>
          <p className="text-xs text-emerald-800 leading-relaxed">
            已绑定主要守护人苏珊（大女儿）。解绑或更换主要守护人需双方确认。
          </p>
        </section>

        <button
          onClick={handleSave}
          className="w-full h-14 rounded-full bg-[#006a65] text-white text-lg font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95"
        >
          <Check className="w-6 h-6" />
          保存账号设置
        </button>
      </div>
    </ElderScreenShell>
  );
}

function SettingSwitch({
  icon,
  title,
  description,
  checked,
  onChange
}: {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full py-3 flex items-center gap-3 text-left"
    >
      <span className="w-10 h-10 rounded-full bg-[#006a65]/10 text-[#006a65] flex items-center justify-center shrink-0">
        {icon}
      </span>
      <span className="flex-1">
        <span className="text-base font-bold block">{title}</span>
        <span className="text-xs text-gray-500 block mt-0.5">{description}</span>
      </span>
      <span className={`w-12 h-7 rounded-full p-1 flex transition-colors ${checked ? 'bg-[#006a65]' : 'bg-gray-200'}`}>
        <span className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
