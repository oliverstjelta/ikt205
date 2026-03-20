import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function AuthGate() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Validering
  const validate = () => {
    if (!email || !password) {
      Alert.alert('Feil', 'E-post og passord kan ikke være tomme');
      return false;
    }
    return true;
  };

  async function signInWithEmail() {
    if (!validate()) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) Alert.alert('Innlogging feilet', error.message);
    setLoading(false);
  }

  async function signUpWithEmail() {
    if (!validate()) return;
    setLoading(true);
    const { data: { session }, error } = await supabase.auth.signUp({ email, password });
    
    if (error) Alert.alert('Registrering feilet', error.message);
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      <TextInput 
        style={styles.input} 
        placeholder="E-post" 
        onChangeText={setEmail} 
        value={email} 
        autoCapitalize="none"
      />
      <TextInput 
        style={styles.input} 
        placeholder="Passord" 
        secureTextEntry 
        onChangeText={setPassword} 
        value={password} 
      />
      <TouchableOpacity style={styles.button} onPress={signInWithEmail} disabled={loading}>
        <Text style={styles.buttonText}>Logg inn</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={signUpWithEmail} disabled={loading}>
        <Text style={styles.buttonText}>Registrer deg</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center', backgroundColor: '#f5f5f5' },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#ddd' },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 10 },
  secondaryButton: { backgroundColor: '#34C759' },
  buttonText: { color: 'white', fontWeight: 'bold' }
});