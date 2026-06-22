import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  DEMO_CHILD_NAME,
  DEMO_CHILD_PHONE,
} from '../lib/demoIdentity';

interface LoginProps {
  role: 'elder' | 'child';
  onLoginSuccess: (phone: string, name: string) => void;
  onSwitchRole: (role: 'elder' | 'child') => void;
  onBack: () => void;
  embedded?: boolean;
  allowRoleSwitch?: boolean;
}

export default function Login({
  role,
  onLoginSuccess,
  onSwitchRole,
  onBack,
  embedded = false,
  allowRoleSwitch = true,
}: LoginProps) {
  const [phone, setPhone] = useState(
    role === 'elder' ? '13812345678' : DEMO_CHILD_PHONE,
  );
  const [code, setCode] = useState('123456');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [loginMethod, setLoginMethod] = useState<'code' | 'password'>('code');
  const [agreed, setAgreed] = useState(true);

  useEffect(() => {
    setPhone(role === 'elder' ? '13812345678' : DEMO_CHILD_PHONE);
    setCode('123456');
    setPassword('123456');
    setLoginMethod('code');
  }, [role]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const handleSendCode = () => {
    if (phone.trim().length !== 11) {
      alert('请输入正确的 11 位手机号码。');
      return;
    }
    setCode('123456');
    setCountdown(60);
    alert('模拟验证码已发送并自动填入：123456');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const targetPhone =
      phone.trim() || (role === 'elder' ? '13812345678' : DEMO_CHILD_PHONE);

    if (targetPhone.length !== 11) {
      alert('请输入正确的 11 位手机号码。');
      return;
    }
    if (loginMethod === 'password' && password.trim().length < 6) {
      alert('请输入至少 6 位登录密码。');
      return;
    }
    if (loginMethod === 'code' && !code.trim()) {
      alert('请输入验证码，演示验证码为 123456。');
      return;
    }
    if (!agreed) {
      alert('请先阅读并同意服务协议与隐私政策。');
      return;
    }

    onLoginSuccess(
      targetPhone,
      role === 'elder' ? '张贵生' : DEMO_CHILD_NAME,
    );
  };

  const compact = embedded;
  const accent = role === 'elder' ? '#2eaaa4' : '#007d77';

  return (
    <div
      className={`${
        compact ? 'h-full min-h-0' : 'min-h-[100dvh]'
      } w-full bg-gradient-to-b from-[#f0f8f5] via-[#fff9f5] to-[#fff7f1] text-[#17211f] flex justify-center relative overflow-hidden font-sans`}
    >
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#9edbd5]/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-28 -right-24 w-80 h-80 rounded-full bg-[#ffb06b]/10 blur-3xl pointer-events-none" />

      {!compact && (
        <button
          type="button"
          onClick={onBack}
          aria-label="返回"
          className="absolute top-6 left-5 z-20 w-10 h-10 rounded-full bg-white/80 border border-white shadow-sm flex items-center justify-center text-[#006a65] active:scale-95"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

      <main
        className={`relative z-10 w-full max-w-[430px] flex flex-col items-center ${
          compact
            ? 'h-full px-4 pt-8 pb-5 overflow-y-auto no-scrollbar'
            : 'min-h-[100dvh] px-6 pt-20 pb-8'
        }`}
      >
        <section className={`flex flex-col items-center ${compact ? 'mb-4' : 'mb-8'}`}>
          <div
            className={`${
              compact ? 'w-[68px] h-[68px] rounded-[20px]' : 'w-[106px] h-[106px] rounded-[28px]'
            } bg-white border border-[#f0dfd2] p-1.5 overflow-hidden shadow-[0_14px_36px_rgba(0,106,101,0.12)]`}
          >
            <img
              src="/brand/ansheng-app-icon.png"
              alt="安声"
              className="w-full h-full object-cover rounded-[inherit]"
            />
          </div>
          <h1
            className={`font-black text-[#006a65] tracking-tight ${
              compact ? 'text-[23px] mt-3' : 'text-[32px] mt-5'
            }`}
          >
            {role === 'elder' ? '老人端' : '子女端'}
          </h1>
          <p className={`${compact ? 'text-[12px] mt-1' : 'text-[15px] mt-2'} text-[#394542]`}>
            时刻相伴，安心无忧
          </p>
        </section>

        <form
          onSubmit={handleSubmit}
          className={`w-full flex flex-col ${
            role === 'child'
              ? `bg-white/75 border border-white shadow-[0_12px_35px_rgba(0,60,57,0.06)] ${
                  compact ? 'rounded-[22px] p-4 gap-3' : 'rounded-[28px] p-5 gap-4'
                }`
              : compact
                ? 'gap-3'
                : 'gap-5'
          }`}
        >
          {role === 'child' && (
            <div className="grid grid-cols-2 border-b border-[#e3ebe9]">
              <button
                type="button"
                onClick={() => setLoginMethod('code')}
                className={`relative h-11 text-sm font-black transition ${
                  loginMethod === 'code' ? 'text-[#007d77]' : 'text-[#40504d]'
                }`}
              >
                手机号登录
                {loginMethod === 'code' && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#008d86]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setLoginMethod('password')}
                className={`relative h-11 text-sm font-black transition ${
                  loginMethod === 'password' ? 'text-[#007d77]' : 'text-[#40504d]'
                }`}
              >
                账号登录
                {loginMethod === 'password' && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#008d86]" />
                )}
              </button>
            </div>
          )}

          <label className="block">
            {role === 'elder' && (
              <span className="block text-sm font-black mb-2">手机号码</span>
            )}
            <span
              className={`flex items-center gap-3 bg-[#f4f6f5] border border-[#dfe6e4] focus-within:border-[#2eaaa4] ${
                compact ? 'h-[54px] rounded-xl px-4' : 'h-[62px] rounded-2xl px-4'
              }`}
            >
              {role === 'child' && <Smartphone className="w-5 h-5 text-[#007d77]" />}
              <input
                id={`phone-${role}`}
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder={loginMethod === 'password' ? '请输入账号或手机号' : '请输入手机号'}
                className="w-full min-w-0 bg-transparent outline-none text-lg font-bold placeholder:text-[#a8b4b1]"
              />
            </span>
          </label>

          {loginMethod === 'code' ? (
            <label className="block">
              {role === 'elder' && (
                <span className="block text-sm font-black mb-2">验证码</span>
              )}
              <span className="flex gap-3">
                <span
                  className={`flex-1 flex items-center gap-3 bg-[#f4f6f5] border border-[#dfe6e4] focus-within:border-[#2eaaa4] ${
                    compact ? 'h-[54px] rounded-xl px-4' : 'h-[62px] rounded-2xl px-4'
                  }`}
                >
                  {role === 'child' && <ShieldCheck className="w-5 h-5 text-[#007d77]" />}
                  <input
                    id={`code-${role}`}
                    type="text"
                    inputMode="numeric"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="6位数字"
                    className="w-full min-w-0 bg-transparent outline-none text-lg font-bold tracking-[0.18em] placeholder:text-[#a8b4b1] placeholder:tracking-normal"
                  />
                </span>
                <button
                  type="button"
                  onClick={handleSendCode}
                  disabled={countdown > 0}
                  className={`shrink-0 font-black text-xs transition active:scale-95 ${
                    compact ? 'w-[94px] rounded-xl' : 'w-[118px] rounded-2xl'
                  } ${
                    countdown > 0
                      ? 'bg-[#dfe4e2] text-[#8b9693]'
                      : role === 'elder'
                        ? 'bg-[#ffad67] text-[#653200] shadow-[0_8px_18px_rgba(255,173,103,0.22)]'
                        : 'bg-transparent text-[#007d77]'
                  }`}
                >
                  {countdown > 0 ? `${countdown} 秒` : '获取验证码'}
                </button>
              </span>
            </label>
          ) : (
            <label className="block">
              <span
                className={`flex items-center gap-3 bg-[#f4f6f5] border border-[#dfe6e4] focus-within:border-[#2eaaa4] ${
                  compact ? 'h-[54px] rounded-xl px-4' : 'h-[62px] rounded-2xl px-4'
                }`}
              >
                <Lock className="w-5 h-5 text-[#007d77]" />
                <input
                  id={`password-${role}`}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="请输入登录密码"
                  className="w-full min-w-0 bg-transparent outline-none text-lg font-bold placeholder:text-[#a8b4b1]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="text-[#71807d]"
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </span>
            </label>
          )}

          {role === 'child' && (
            <button
              type="button"
              onClick={() => setAgreed((value) => !value)}
              className="flex items-start gap-2 text-left text-[11px] leading-5 text-[#52605d]"
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                  agreed
                    ? 'bg-[#00877f] border-[#00877f] text-white'
                    : 'bg-white border-[#bac6c3] text-transparent'
                }`}
              >
                <Check className="w-3 h-3" strokeWidth={3} />
              </span>
              <span>我已阅读并同意《服务协议》和《隐私政策》</span>
            </button>
          )}

          <button
            type="submit"
            style={{ backgroundColor: accent }}
            className={`w-full text-white font-black flex items-center justify-center gap-2 shadow-[0_12px_24px_rgba(0,125,119,0.22)] active:scale-[0.985] transition ${
              compact ? 'h-[50px] rounded-xl text-base' : 'h-16 rounded-[22px] text-xl'
            }`}
          >
            {role === 'elder' ? '立即登录' : '登录'}
            {role === 'child' && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {role === 'elder' && (
          <p className="mt-3 text-[11px] font-bold text-[#16877f]">
            演示验证码：123456，可直接点击登录
          </p>
        )}

        {allowRoleSwitch && (
          <button
            type="button"
            onClick={() => onSwitchRole(role === 'elder' ? 'child' : 'elder')}
            className={`font-black text-[#007d77] active:scale-95 ${
              role === 'child'
                ? 'mt-8 px-6 h-11 rounded-full bg-[#e8edeb] flex items-center gap-2 text-sm'
                : 'mt-7 text-base'
            }`}
          >
            {role === 'child' && <Smartphone className="w-4 h-4" />}
            {role === 'elder' ? '子女端登录入口' : '切换至老人端登录'}
          </button>
        )}

        {!compact && (
          <div className="mt-auto pt-7 text-center text-xs text-[#74807d]">
            登录即表示同意
            <button type="button" className="mx-1 font-bold text-[#007d77] underline">
              服务条款
            </button>
            与
            <button type="button" className="ml-1 font-bold text-[#007d77] underline">
              隐私协议
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
