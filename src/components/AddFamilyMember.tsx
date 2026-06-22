import { useState } from 'react';
import { ArrowLeft, User, Camera, ShieldAlert, CheckCircle, Tag, Smartphone, Users } from 'lucide-react';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';

interface AddFamilyMemberProps {
  user: { uid: string };
  onBack: () => void;
  onNavigate: (page: string) => void;
}

export default function AddFamilyMember({ user, onBack, onNavigate }: AddFamilyMemberProps) {
  const { embedded } = useViewport();
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  
  // Use a random warm placeholder avatar
  const [avatar, setAvatar] = useState('https://lh3.googleusercontent.com/aida-public/AB6AXuDa2CKi1qdK2wCN8SZwI9qe8CONkIsvWheELALEZFjA635jVciq696hepTGgAuJgonNzgy4AYu7I0RsUUjgdMicFPKGRewIZX0kO3v8bzVNNMsqEDbLpniCLvqMWBMWrw5OBHRe_CTmjW_Y4ITh4cWSwONvHvao2IUBBndT3bSQWJxOKz6Cip-6NAc67xdapIgj2b_MwEvkpNT-auykWTJnUEkbwtthI6fSwQvoA-CnUSCGbvyoHXSsvreoQ-2G0jZKgxz1rI97-ZYd');

  const tags = ['大女儿', '小儿子', '孙子', '护工'];

  const handleTagClick = (tag: string) => {
    setRelationship(tag);
  };

  const handleCameraUpload = () => {
    // Cycles images so they see some new cute avatars!
    const testAvatars = [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDa2CKi1qdK2wCN8SZwI9qe8CONkIsvWheELALEZFjA635jVciq696hepTGgAuJgonNzgy4AYu7I0RsUUjgdMicFPKGRewIZX0kO3v8bzVNNMsqEDbLpniCLvqMWBMWrw5OBHRe_CTmjW_Y4ITh4cWSwONvHvao2IUBBndT3bSQWJxOKz6Cip-6NAc67xdapIgj2b_MwEvkpNT-auykWTJnUEkbwtthI6fSwQvoA-CnUSCGbvyoHXSsvreoQ-2G0jZKgxz1rI97-ZYd',
      'https://placeholder.co/150',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDZ6haFiXZPhtxz5xt8NZ8ta_6KXXbFAZHF5w5E5V9UADjO_FRW3SWBRMTWXmE0JXfjbad-dFwW9SAav0mlNTLhjei7JtjTCuGrLLsHxSrwnZLi0lUhtihdxm8JUjySF4RwajjGLlCqusqH8EyXyrm7CLCpwMg5CnqOqX0wbuxORB2ff1vtfaIOYo9cvbSEAJrukaDtCX1EJuprs3wA6yz_exs-0Y7CLYcLp0asEtds1hjiHavQvgT8n5PUHAtFYdZDPdtqFP1Ju75d1OA',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAw-ETrjS3CdVjJ4c2eX-egl7rhxWZQg8p9lTrZ43yGn5m67xhOJAbaEUPc2fY_t3WltBbO7iL--6EKFhcoL5RP3qscJE-ElE0GW2Tfbp3smZ4reot5pRFHckkrqdDLTRvfnMXz5XZt4Zsys49n5Icb8FHHD6HkiGI9EZ3-pOq2X2CFqi9FqkplhAHuoNdf612Mfm7wNtiClMXRD17bbouD0i9pePdgKFDglFo0iODaIG26sKLDbPdraDUXpUlnVjZRez43woknbqzw'
    ];
    const nextAv = testAvatars[Math.floor(Math.random() * testAvatars.length)];
    setAvatar(nextAv);
    alert('【模拟拍照/文件上传】已成功替换头像照片！');
  };

  const handleConfirm = async () => {
    if (!name.trim()) {
      alert('请添加姓名细节');
      return;
    }
    if (!relationship.trim()) {
      alert('请选择或填写一个您与他的家庭关系');
      return;
    }
    if (!phone.trim() || phone.length < 11) {
      alert('请输入正确的11位紧急联系人手机号');
      return;
    }

    await DbHelper.addFamilyMember({
      elderUid: user.uid,
      name: name.trim(),
      relationship: relationship.trim(),
      phone: phone.trim(),
      avatar
    });

    alert('添加新家人成功！已同步至云端。');
    onBack();
  };

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex flex-col font-sans max-w-[430px] mx-auto relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Top Header */}
      <header className="flex justify-between items-center w-full px-6 h-16 bg-surface shrink-0 border-b border-surface-container-high z-40">
        <button 
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-start text-[#006a65] active:opacity-70 transition-opacity"
        >
          <ArrowLeft className="w-6 h-6 rotate-180" />
        </button>
        <h1 className="font-display text-lg font-bold text-primary flex-1 text-center pr-10">
          添加新家人
        </h1>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-6 py-6 flex flex-col gap-6 overflow-y-auto no-scrollbar pb-32">
        
        {/* Avatar Upload trigger */}
        <section className="flex flex-col items-center justify-center pt-4">
          <div 
            onClick={handleCameraUpload}
            className="relative group cursor-pointer active:scale-95 transition-transform duration-200"
          >
            <div className="w-28 h-28 rounded-full bg-white border-4 border-surface shadow-[0_4px_24px_rgba(0,106,101,0.06)] flex items-center justify-center overflow-hidden">
              <img alt="头像" src={avatar} className="w-full h-full object-cover" />
            </div>
            
            <div className="absolute bottom-0 right-0 w-10 h-10 bg-primary rounded-full border-2 border-white flex items-center justify-center shadow-md text-white">
              <Camera className="w-5 h-5 text-white fill-current" />
            </div>
          </div>
          <p className="mt-4 font-sans text-sm font-semibold text-on-surface-variant">点击选择或拍照上传</p>
        </section>

        {/* Input Fields */}
        <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-5 mt-4">
          
          {/* Name Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-bold text-on-surface-variant pl-1">姓名</label>
            <div className="relative bg-white rounded-2xl flex items-center h-14 px-4 border border-outline-variant/60 focus-within:border-primary focus-within:shadow-[0_4px_12px_rgba(0,106,101,0.04)] transition-all">
              <User className="w-5 h-5 text-primary mr-3" />
              <input 
                id="memberName"
                type="text" 
                placeholder="请输入家人真实姓名" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 bg-transparent border-none p-0 text-base text-on-surface placeholder:text-outline-variant focus:outline-none"
              />
            </div>
          </div>

          {/* Relationship Relation Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-bold text-on-surface-variant pl-1">关系</label>
            <div className="relative bg-white rounded-2xl flex items-center h-14 px-4 border border-outline-variant/60 focus-within:border-primary focus-within:shadow-[0_4px_12px_rgba(0,106,101,0.04)] transition-all">
              <Users className="w-5 h-5 text-primary mr-3" />
              <input 
                id="memberRelation"
                type="text" 
                placeholder="家庭关系，例如：大女儿，小护工" 
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="flex-1 bg-transparent border-none p-0 text-base text-on-surface placeholder:text-outline-variant focus:outline-none"
              />
            </div>

            {/* Quick labels selection tags */}
            <div className="flex flex-wrap gap-2.5 mt-2">
              {tags.map((tag, idx) => (
                <button 
                  key={idx}
                  type="button"
                  onClick={() => handleTagClick(tag)}
                  className={`px-4 py-2 rounded-full font-sans text-sm font-medium transition-all active:scale-95 border ${
                    relationship === tag 
                      ? 'bg-primary-container text-white border-primary-container' 
                      : 'bg-white text-on-surface-variant border-[#ede1d0]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Phone Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-bold text-on-surface-variant pl-1">手机号码</label>
            <div className="relative bg-white rounded-2xl flex items-center h-14 px-4 border border-outline-variant/60 focus-within:border-primary focus-within:shadow-[0_4px_12px_rgba(0,106,101,0.04)] transition-all">
              <Smartphone className="w-5 h-5 text-primary mr-3" />
              <input 
                id="memberPhone"
                type="tel" 
                maxLength={11}
                placeholder="用于绑定同步与紧急一键呼叫" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 bg-transparent border-none p-0 text-base text-on-surface placeholder:text-outline-variant focus:outline-none"
              />
            </div>
          </div>
        </form>
      </main>

      {/* Footer trigger confirmations */}
      <div className="absolute bottom-0 left-0 right-0 w-full px-6 pb-8 pt-4 bg-gradient-to-t from-[#fff8f3] via-[#fff8f3] to-transparent z-40 max-w-[430px] mx-auto">
        <button 
          onClick={handleConfirm}
          className="w-full h-14 bg-primary text-white rounded-full font-display text-lg font-bold shadow-[0_8px_20px_rgba(0,106,101,0.2)] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-5 h-5" />
          确认添加
        </button>
      </div>
    </div>
  );
}
