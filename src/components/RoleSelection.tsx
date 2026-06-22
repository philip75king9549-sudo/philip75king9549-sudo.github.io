import { useState } from 'react';
import { Check, CircleHelp, PersonStanding, UsersRound } from 'lucide-react';

interface RoleSelectionProps {
  onSelectRole: (role: 'elder' | 'child') => void;
  embedded?: boolean;
}

export default function RoleSelection({
  onSelectRole,
  embedded = false,
}: RoleSelectionProps) {
  const [selected, setSelected] = useState<'elder' | 'child' | null>(null);
  const compact = embedded;

  const options = [
    {
      role: 'elder' as const,
      title: '我是长辈',
      description: compact
        ? '大字体、简易操作，快速报平安与求助。'
        : '大字体、简易操作，快速报平安与求助。',
      icon: PersonStanding,
      iconBg: 'bg-[#e7f6f4]',
      iconColor: 'text-[#007d77]',
    },
    {
      role: 'child' as const,
      title: '我是子女',
      description: compact
        ? '随时查看状态，接收提醒与健康报告。'
        : '随时查看长辈状态，接收提醒与健康报告。',
      icon: UsersRound,
      iconBg: 'bg-[#fff1e7]',
      iconColor: 'text-[#9a5500]',
    },
  ];

  return (
    <div
      className={`${
        compact ? 'h-full min-h-0' : 'min-h-[100dvh]'
      } w-full bg-[#fff9f5] text-[#211a16] flex justify-center font-sans overflow-hidden`}
    >
      <div
        className={`w-full max-w-[430px] flex flex-col ${
          compact
            ? 'h-full px-4 pt-6 pb-5'
            : 'min-h-[100dvh] px-5 pt-7 pb-28'
        }`}
      >
        <header className={`${compact ? 'h-10' : 'h-12'} flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-2">
            <img
              src="/brand/ansheng-app-icon.png"
              alt=""
              className={`${compact ? 'w-6 h-6' : 'w-7 h-7'} rounded-lg object-cover`}
            />
            <span
              className={`font-black text-[#00746f] tracking-tight ${
                compact ? 'text-lg' : 'text-xl'
              }`}
            >
              安声
            </span>
          </div>
          <button
            type="button"
            aria-label="帮助"
            onClick={() =>
              alert('长辈端用于报平安、健康打卡与紧急求助；子女端用于远程守护和接收提醒。')
            }
            className={`${compact ? 'w-8 h-8' : 'w-10 h-10'} rounded-full flex items-center justify-center text-[#2c3e3c] active:bg-white active:scale-95`}
          >
            <CircleHelp className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </header>

        <main className={`flex-1 min-h-0 ${compact ? 'pt-5' : 'pt-10'}`}>
          <section className={`text-center ${compact ? 'mb-5' : 'mb-9'}`}>
            <h1
              className={`leading-tight font-black tracking-tight ${
                compact ? 'text-[22px]' : 'text-[28px]'
              }`}
            >
              请选择您的身份
            </h1>
            <p
              className={`text-[#594f49] ${
                compact ? 'mt-2 text-[11px] leading-4' : 'mt-3 text-[15px] leading-6'
              }`}
            >
              这将帮助我们为您定制最合适的界面和功能。
            </p>
          </section>

          <div className={compact ? 'space-y-3' : 'space-y-4'}>
            {options.map((option) => {
              const Icon = option.icon;
              const active = selected === option.role;
              return (
                <button
                  key={option.role}
                  type="button"
                  onClick={() => setSelected(option.role)}
                  className={`w-full bg-white flex items-center text-left border-2 shadow-[0_8px_28px_rgba(67,45,31,0.05)] transition-all active:scale-[0.985] ${
                    compact
                      ? 'min-h-[94px] rounded-[20px] px-4 py-3 gap-3'
                      : 'min-h-[116px] rounded-[24px] px-5 py-4 gap-5'
                  } ${
                    active
                      ? 'border-[#2baea7] shadow-[0_10px_30px_rgba(43,174,167,0.13)]'
                      : 'border-transparent'
                  }`}
                >
                  <span
                    className={`${compact ? 'w-13 h-13 rounded-xl' : 'w-16 h-16 rounded-2xl'} shrink-0 flex items-center justify-center ${option.iconBg}`}
                  >
                    <Icon
                      className={`${compact ? 'w-7 h-7' : 'w-9 h-9'} ${option.iconColor}`}
                      strokeWidth={2.4}
                    />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span
                      className={`block font-black ${compact ? 'text-[17px] mb-0.5' : 'text-xl mb-1'}`}
                    >
                      {option.title}
                    </span>
                    <span
                      className={`block text-[#594f49] ${
                        compact ? 'text-[10px] leading-[1.4]' : 'text-[13px] leading-[1.45]'
                      }`}
                    >
                      {option.description}
                    </span>
                  </span>
                  <span
                    className={`${compact ? 'w-6 h-6' : 'w-7 h-7'} rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-[#2baea7] border-[#2baea7] text-white'
                        : 'border-[#b9ceca] text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        </main>

        <div
          className={
            compact
              ? 'pt-4 shrink-0'
              : 'fixed bottom-0 left-0 right-0 px-5 pb-7 pt-5 bg-gradient-to-t from-[#fff9f5] via-[#fff9f5] to-transparent flex justify-center'
          }
        >
          <button
            type="button"
            disabled={!selected}
            onClick={() => selected && onSelectRole(selected)}
            className={`w-full h-14 rounded-full font-black transition-all ${
              compact ? 'text-sm' : 'max-w-[390px] text-base'
            } ${
              selected
                ? 'bg-[#2eaaa4] text-white shadow-[0_10px_24px_rgba(46,170,164,0.25)] active:scale-[0.98]'
                : 'bg-[#dfe3e0] text-[#9aa09d] cursor-not-allowed'
            }`}
          >
            下一步
          </button>
        </div>
      </div>
    </div>
  );
}
