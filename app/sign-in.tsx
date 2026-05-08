import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, Alert } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { NeomorphicInput, NeomorphicButton } from '../components/Neomorphic';
import Colors from '../constants/Colors';
import { FontAwesome } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';

export default function SignInScreen() {
  const { message } = useLocalSearchParams<{ message?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSignIn = async () => {
    setErrorMessage('');
    
    if (!email || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      setErrorMessage(error.message);
    }
    // AuthProvider will automatically redirect to home on success
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <Text style={styles.title}>NOTA</Text>
        
        <View style={styles.formContainer}>
          
          {message ? (
            <Text style={styles.successText}>{message}</Text>
          ) : null}

          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <NeomorphicInput 
              placeholder="Email" 
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordContainer}>
              <NeomorphicInput 
                style={styles.passwordInput}
                placeholder="Password" 
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity 
                style={styles.eyeIcon} 
                onPress={() => setShowPassword(!showPassword)}
              >
                <FontAwesome name={showPassword ? "eye" : "eye-slash"} size={20} color="#000" />
              </TouchableOpacity>
            </View>
          </View>

          <NeomorphicButton 
            title={loading ? "Signing in..." : "Sign in"} 
            style={styles.signInButton} 
            onPress={handleSignIn} 
            disabled={loading}
          />

          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <Link href="/sign-up" asChild>
              <TouchableOpacity>
                <Text style={styles.signUpText}>Sign up</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0', // Hardcode to avoid dark mode overrides
    alignItems: 'center', // Center content for web
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 450, // Mobile width constraint
    paddingHorizontal: 35,
    paddingTop: 100, 
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    marginBottom: 80,
    letterSpacing: 2,
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 15,
    fontWeight: 'bold',
  },
  successText: {
    color: '#4CAF50',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 15,
    fontWeight: 'bold',
  },
  formContainer: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 10,
    color: '#A09090',
    marginBottom: 6,
    marginLeft: 15,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    paddingRight: 50,
  },
  eyeIcon: {
    position: 'absolute',
    right: 20,
  },
  signInButton: {
    marginTop: 15,
    marginBottom: 20,
    paddingVertical: 18,
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#333',
    fontSize: 12,
  },
  signUpText: {
    color: '#FF9B9B',
    fontSize: 12,
  },
});
