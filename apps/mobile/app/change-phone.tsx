import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View, type TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Button, Card, Input, Screen, T, colors, font } from '../components/ui';
import { toast } from '../components/toast';

/** Change the login mobile number: enter the new number, confirm it with an OTP sent to that number. */
export default function ChangePhone() {
  const { user, setUser } = useAuth();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const otpRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  async function send() {
    setError(null);
    if (!/^[6-9]\d{9}$/.test(phone)) return setError('Enter a valid 10-digit mobile number');
    if (phone === user?.phone) return setError('This is already your registered number');
    setBusy(true);
    try {
      const r = await api.auth.requestPhoneChange(phone);
      setHint(r.devHint ? `Testing mode: OTP is ${r.devHint}` : null);
      setStep('otp');
      setCode('');
      setResendIn(30);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(otp = code) {
    if (otp.length !== 4) return setError('Enter the 4-digit OTP');
    setError(null);
    setBusy(true);
    try {
      const updated = await api.auth.verifyPhoneChange(phone, otp);
      setUser(updated);
      toast.success('Mobile number updated', `You will now log in with +91 ${updated.phone}`);
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setCode('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={[]}>
        {step === 'phone' ? (
          <>
            <Card>
              <Input label="Current number" value={`+91 ${user?.phone ?? ''}`} editable={false} style={{ backgroundColor: colors.beige, color: colors.muted }} />
              <T style={{ fontFamily: font.medium, color: colors.ink, marginBottom: 6 }}>New mobile number</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ height: 48, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.beige, justifyContent: 'center' }}>
                  <T style={{ fontFamily: font.medium }}>+91</T>
                </View>
                <View style={{ flex: 1 }}>
                  <Input keyboardType="number-pad" maxLength={10} placeholder="98765 43210" value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, ''))} style={{ fontSize: 17, letterSpacing: 1 }} />
                </View>
              </View>
              <T v="tiny">We will send an OTP to the new number. Your orders, addresses and coins stay with your account.</T>
            </Card>
            {error && <T style={{ color: colors.danger, marginTop: 10 }}>{error}</T>}
            <Button title="Send OTP" size="lg" style={{ marginTop: 18 }} loading={busy} disabled={phone.length !== 10} onPress={send} />
          </>
        ) : (
          <>
            <Pressable onPress={() => setStep('phone')}>
              <T style={{ color: colors.primary, marginBottom: 12 }}>← Use a different number</T>
            </Pressable>
            <T v="h1">Verify new number</T>
            <T v="small" style={{ marginTop: 4 }}>Enter the OTP sent to +91 {phone}</T>
            {hint && (
              <View style={{ backgroundColor: colors['light-green'], padding: 10, borderRadius: 10, marginTop: 12 }}>
                <T style={{ color: colors.primary }}>{hint}</T>
              </View>
            )}
            <Pressable onPress={() => otpRef.current?.focus()} style={{ flexDirection: 'row', gap: 12, marginTop: 20, marginBottom: 14 }}>
              {[0, 1, 2, 3].map((i) => (
                <View key={i} style={{ flex: 1, height: 60, borderRadius: 16, borderWidth: 2, borderColor: code.length === i ? colors.primary : code[i] ? '#86b79b' : colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ fontFamily: font.bold, fontSize: 26, color: colors.ink }}>{code[i] ?? ''}</T>
                </View>
              ))}
            </Pressable>
            <TextInput
              ref={otpRef}
              autoFocus
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={4}
              value={code}
              onChangeText={(t) => {
                const v = t.replace(/\D/g, '').slice(0, 4);
                setCode(v);
                if (v.length === 4 && !busy) verify(v);
              }}
              style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
            />
            {error && <T style={{ color: colors.danger, marginBottom: 8 }}>{error}</T>}
            <Button title="Verify & update" size="lg" loading={busy} disabled={code.length !== 4} onPress={() => verify()} />
            <Pressable disabled={resendIn > 0} onPress={send} style={{ marginTop: 16, alignItems: 'center' }}>
              <T style={{ color: resendIn > 0 ? colors.muted : colors.primary }}>{resendIn > 0 ? `Resend OTP in ${resendIn}s` : 'Resend OTP'}</T>
            </Pressable>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
