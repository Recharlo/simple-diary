import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (!data.session) {
          setInfoMsg('注册成功！请前往邮箱查收确认链接，确认后即可登录。');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败，请重试';
      if (msg.includes('Invalid login credentials')) {
        setErrorMsg('邮箱或密码不正确');
      } else if (msg.includes('Password should be at least')) {
        setErrorMsg('密码长度至少需要 6 位');
      } else if (msg.includes('User already registered')) {
        setErrorMsg('该邮箱已注册，请直接登录');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-5"
      style={{ backgroundColor: 'var(--bg-app)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-[32px] p-8 sm:p-10"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          boxShadow: '0 24px 60px -20px rgba(28, 25, 23, 0.12)',
        }}
      >
        <div className="mb-8">
          <p
            className="text-[11px] font-medium tracking-[0.16em] uppercase flex items-center gap-1.5"
            style={{ color: 'var(--text-tertiary)' }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Moments · 云端日记
          </p>
          <h1
            className="font-editorial text-3xl font-semibold tracking-tight mt-2"
            style={{ color: 'var(--text-primary)' }}
          >
            {mode === 'signin' ? '欢迎回到素记' : '创建你的素记本'}
          </h1>
          <p
            className="text-xs mt-2 leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {mode === 'signin'
              ? '登录后即可在手机和电脑间实时同步你的私密日记。'
              : '注册一个账号，所有文字、图片与视频将私密保存在云端。'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block text-[11px] font-medium mb-1.5"
              style={{ color: 'var(--text-tertiary)' }}
            >
              邮箱
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-4 py-3 rounded-2xl text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-muted)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label
              className="block text-[11px] font-medium mb-1.5"
              style={{ color: 'var(--text-tertiary)' }}
            >
              密码
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 6 位字符"
              className="w-full px-4 py-3 rounded-2xl text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-muted)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-500 px-1">{errorMsg}</p>
          )}
          {infoMsg && (
            <p
              className="text-xs px-3 py-2.5 rounded-xl"
              style={{
                backgroundColor: 'var(--bg-muted)',
                color: 'var(--text-primary)',
              }}
            >
              {infoMsg}
            </p>
          )}

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-medium text-white transition-opacity disabled:opacity-50 mt-2"
            style={{
              backgroundColor: 'var(--accent)',
              boxShadow: '0 10px 24px -8px rgba(217, 119, 87, 0.5)',
            }}
          >
            <span>{loading ? '处理中...' : mode === 'signin' ? '登录' : '注册'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </motion.button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className="text-xs transition-colors"
            style={{ color: 'var(--text-secondary)' }}
          >
            {mode === 'signin'
              ? '还没有账号？点击注册'
              : '已有账号？返回登录'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
