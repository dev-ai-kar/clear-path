import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/contexts/theme-context';

// Patient data is only readable by signed-in staff, so nothing below this renders without a session.
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = async () => {
    setBusy(true);
    setError('');
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) setError(signInError.message);
    setPassword('');
    setBusy(false);
  };

  if (session) return <>{children}</>;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {!ready ? (
        <ActivityIndicator size="large" />
      ) : (
        <>
          <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.onSurface }]}>Staff Sign In</Text>
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry
            autoComplete="current-password"
            onSubmitEditing={signIn}
          />
          <HelperText type="error" visible={!!error}>{error}</HelperText>
          <Button mode="contained" onPress={signIn} loading={busy} disabled={busy || !email.trim() || !password}>
            Sign In
          </Button>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, gap: 12 },
  title: { textAlign: 'center', marginBottom: 12 },
});
