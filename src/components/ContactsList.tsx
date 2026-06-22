import { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Phone, 
  PlusCircle, 
  Pencil, 
  Trash2, 
  Camera, 
  Check 
} from 'lucide-react';
import { FamilyMember } from '../types';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';
import ElderScreenShell from './ElderScreenShell';

interface ContactsListProps {
  user: { name: string; uid: string };
  onNavigate: (page: string) => void;
  mode?: 'standalone' | 'embedded';
}

export default function ContactsList({ user, onNavigate, mode }: ContactsListProps) {
  const { embedded } = useViewport();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  
  // Edit Form State
  const [editName, setEditName] = useState('');
  const [editRelationship, setEditRelationship] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    DbHelper.getFamilyMembers(user.uid, (data) => {
      setMembers(data);
    }).then((fn) => {
      unsub = fn;
    });
    return () => {
      if (unsub) unsub();
    };
  }, [user.uid]);

  const handleDial = (mem: FamilyMember) => {
    alert(`正在呼叫 ${mem.name} (${mem.phone})...`);
    window.location.href = `tel:${mem.phone.replace(/\s+/g, '')}`;
  };

  const handleStartEdit = (mem: FamilyMember) => {
    setEditingMember(mem);
    setEditName(mem.name);
    setEditRelationship(mem.relationship);
    setEditPhone(mem.phone);
    setEditAvatar(mem.avatar);
    setShowDeleteConfirm(false);
  };

  const confirmRealDelete = async () => {
    if (!editingMember) return;
    await DbHelper.deleteFamilyMember(editingMember.id, user.uid);
    setEditingMember(null);
  };

  const handleConfirmEdit = async () => {
    if (!editingMember) return;
    if (!editName.trim() || !editPhone.trim() || !editRelationship.trim()) {
      alert('请将信息填写完整后再保存');
      return;
    }
    
    await DbHelper.updateFamilyMember(editingMember.id, {
      elderUid: user.uid,
      name: editName.trim(),
      phone: editPhone.trim(),
      relationship: editRelationship.trim(),
      avatar: editAvatar
    });
    setEditingMember(null);
    alert('家人信息已保存');
  };

  const handleCameraUpload = () => {
    const images = [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuES8n0zW3pLCH-KkK0E797yXlEiv8z13d9U8U86L-z_e0Lz98L9v_E5W5Hw7g=s240',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuER9m0zW3pLCH-KkK0E797yXlEiv8z13d9U8U86L-z_e0Lz98L9v_E5W5Hw7g=s240',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuEV8n0zW3pLCH-KkK0E797yXlEiv8z13d9U8U86L-z_e0Lz98L9v_E5W5Hw7g=s240'
    ];
    const nextIdx = (images.indexOf(editAvatar) + 1) % images.length;
    setEditAvatar(images[nextIdx]);
  };

  // Render Edit Screen Mode
  if (editingMember) {
    return (
      <ElderScreenShell
        mode={mode}
        header={
          <header className="flex justify-between items-center w-full px-6 h-16 bg-white shrink-0 border-b border-surface-container-high z-45">
            <button 
              onClick={() => setEditingMember(null)}
              className="w-10 h-10 flex items-center justify-start text-[#006a65] active:opacity-70 transition-opacity cursor-pointer animate-fade-in"
            >
              <ArrowLeft className="w-6 h-6 animate-fade-in" />
            </button>
            <h1 className="font-display text-lg font-bold text-[#006a65] flex-1 text-center pr-10 animate-fade-in">
              修改家人信息
            </h1>
          </header>
        }
      >
        <div className="px-6 py-6 flex flex-col gap-6 pb-6 animate-fade-in">
          {/* Avatar Upload trigger */}
          <section className="flex flex-col items-center justify-center pt-2">
            <div 
              onClick={handleCameraUpload}
              className="relative group cursor-pointer active:scale-95 transition-transform duration-200"
            >
              <div className="w-28 h-28 rounded-full bg-white border-4 border-white shadow-[0_4px_24px_rgba(0,106,101,0.06)] flex items-center justify-center overflow-hidden">
                <img alt="头像" src={editAvatar} className="w-full h-full object-cover" />
              </div>
              
              <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#006a65] flex items-center justify-center border-2 border-white shadow-xs">
                <Camera className="w-4 h-4 text-white" />
              </div>
            </div>
            <p className="text-xs text-on-surface-variant font-bold mt-2 font-sans">点击更换头像</p>
          </section>

          {/* Form items */}
          <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-5 font-sans">
            {/* Name input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-bold text-gray-600 pl-1">真实姓名</label>
              <div className="bg-white rounded-2xl flex items-center h-14 px-4 border border-[#ede1d0] focus-within:border-[#006a65] focus-within:shadow-[0_4px_12px_rgba(0,106,101,0.04)] transition-all">
                <input 
                  type="text" 
                  placeholder="请输入姓名" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 bg-transparent border-none p-0 text-base text-gray-850 placeholder:text-gray-300 focus:outline-none"
                />
              </div>
            </div>

            {/* Relationship selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-bold text-gray-600 pl-1">对应称呼</label>
              <div className="bg-white rounded-2xl flex items-center h-14 px-4 border border-[#ede1d0] focus-within:border-[#006a65] focus-within:shadow-[0_4px_12px_rgba(0,106,101,0.04)] transition-all">
                <input 
                  type="text" 
                  placeholder="如: 大儿子、二女儿、大孙子..." 
                  value={editRelationship}
                  onChange={(e) => setEditRelationship(e.target.value)}
                  className="flex-1 bg-transparent border-none p-0 text-base text-gray-850 placeholder:text-gray-300 focus:outline-none"
                />
              </div>
            </div>

            {/* Phone input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-bold text-gray-600 pl-1">手机号码</label>
              <div className="relative bg-white rounded-2xl flex items-center h-14 px-4 border border-[#ede1d0] focus-within:border-[#006a65] focus-within:shadow-[0_4px_12px_rgba(0,106,101,0.04)] transition-all">
                <Phone className="w-5 h-5 text-[#006a65] mr-3" />
                <input 
                  type="tel" 
                  maxLength={11}
                  placeholder="用于绑定同步与紧急一键呼叫" 
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="flex-1 bg-transparent border-none p-0 text-base text-gray-800 placeholder:text-gray-300 focus:outline-none"
                />
              </div>
            </div>
          </form>

          {/* Delete Contact Section */}
          <div className="mt-8 border-t border-rose-100 pt-6">
            {showDeleteConfirm ? (
              <div className="bg-rose-50 border border-rose-200/50 rounded-2xl p-4.5 text-center animate-slide-up font-sans">
                <p className="text-sm font-bold text-rose-950 mb-3.5">确定真的要删除「{editingMember.name}」吗？</p>
                <div className="flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 py-3 rounded-xl bg-white text-gray-600 font-bold border border-gray-200 text-xs.5 cursor-pointer"
                  >
                    暂不删除
                  </button>
                  <button 
                    type="button"
                    onClick={confirmRealDelete}
                    className="flex-1 py-3 rounded-xl bg-rose-600 text-white font-bold text-xs.5 shadow-xs cursor-pointer"
                  >
                    确定删除
                  </button>
                </div>
              </div>
            ) : (
              <button 
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="w-full h-13 border border-rose-100 bg-rose-50/50 hover:bg-rose-50 text-rose-600 rounded-2xl text-xs.5 font-bold transition flex items-center justify-center gap-2 active:scale-95 outline-none cursor-pointer font-sans"
              >
                <Trash2 className="w-4.5 h-4.5" />
                删除该家人联系人
              </button>
            )}
          </div>
        </div>

        {/* Hide the edit footer while delete confirmation is open to avoid covering its actions. */}
        {!showDeleteConfirm && (
          <div className="sticky bottom-0 left-0 right-0 w-full px-6 pb-8 pt-4 bg-gradient-to-t from-[#fff8f3] via-[#fff8f3] to-transparent z-50 max-w-[430px] mx-auto flex gap-4">
            <button 
              type="button"
              onClick={() => setEditingMember(null)}
              className="flex-1 h-14 bg-white border border-[#ede1d0] text-gray-600 rounded-full font-bold text-base shadow-xs active:scale-95 transition-all text-center cursor-pointer"
            >
              取消
            </button>
            
            <button 
              type="button"
              onClick={handleConfirmEdit}
              className="flex-1 h-14 bg-[#006a65] text-white rounded-full font-display text-base font-bold shadow-[0_8px_20px_rgba(0,106,101,0.18)] active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-5 h-5 text-white" />
              保存修改
            </button>
          </div>
        )}
      </ElderScreenShell>
    );
  }

  // Render contacts listing
  return (
    <ElderScreenShell
      mode={mode}
      showBottomNav={true}
      activeTab="contacts"
      onNavigate={onNavigate}
      header={
        <header className="bg-surface-bright flex justify-between items-center w-full px-6 h-16 border-b border-surface-container-high shrink-0 z-40">
          <button 
            onClick={() => onNavigate('elder-home')}
            className="w-10 h-10 flex items-center justify-center rounded-full active:scale-95 text-[#006a65] cursor-pointer"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="font-display text-xl font-bold text-[#006a65]">我的家人</h1>
          <div className="w-10" /> {/* Spacer */}
        </header>
      }
    >
      <div className="px-6 pt-6 flex flex-col gap-4">
        {/* Contact Cards listing */}
        {members.map(m => (
          <article 
            key={m.id}
            className="bg-white rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,106,101,0.03)] border border-[#ede1d0]/40 flex items-center justify-between active:scale-[0.98] transition-transform hover:shadow-sm"
          >
            <div className="flex items-center gap-5">
              <button 
                onClick={() => handleDial(m)}
                className="relative rounded-full overflow-hidden w-16 h-16 border-2 border-primary-container/20 group cursor-pointer"
              >
                <img alt={m.name} src={m.avatar} className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-300" referrerPolicy="no-referrer" />
              </button>
              
              <div className="flex flex-col justify-center">
                <h2 className="font-display text-lg font-bold text-on-surface mb-0.5">{m.name}</h2>
                <p className="text-sm font-semibold tracking-wide text-on-surface-variant font-sans">{m.phone}</p>
                <span className="text-[11px] font-bold text-[#006a65] bg-[#e6f4ea] self-start px-2 py-0.5 rounded-full border border-[#006a65]/10 mt-1 font-sans">
                  {m.relationship}
                </span>
              </div>
            </div>

            {/* Action buttons (Edit Pencil & Call Phone) */}
            <div className="flex items-center gap-2.5">
              <button 
                onClick={() => handleStartEdit(m)}
                className="w-11 h-11 bg-[#fff8f3] border border-[#ede1d0]/70 text-[#006a65] hover:bg-[#ebdccd]/20 rounded-full flex items-center justify-center active:scale-90 transition-all shadow-2xs cursor-pointer"
                title="修改信息"
              >
                <Pencil className="w-5 h-5 text-[#006a65]" />
              </button>
              
              <button 
                onClick={() => handleDial(m)}
                className="w-12 h-12 bg-[#006a65] hover:bg-[#208f89] text-white rounded-full flex items-center justify-center hover:opacity-95 active:scale-90 transition-all shadow-sm cursor-pointer"
              >
                <Phone className="w-5 h-5 text-white" />
              </button>
            </div>
          </article>
        ))}

        {/* Add Family Member Trigger block */}
        <button 
          onClick={() => onNavigate('add-member')}
          className="w-full mt-4 py-4 rounded-2xl border-2 border-dashed border-[#bcc9c7] text-[#006a65] flex items-center justify-center gap-3 hover:bg-surface-low hover:border-primary transition-all active:scale-[0.98] cursor-pointer font-sans"
        >
          <PlusCircle className="w-6 h-6 text-[#006a65]" />
          <span className="text-base font-bold">添加新家人</span>
        </button>
      </div>
    </ElderScreenShell>
  );
}
