import React from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, ViewProps, TextInputProps, TouchableOpacityProps } from 'react-native';
import Colors from '../constants/Colors';

export function NeomorphicView({ style, children, ...props }: ViewProps) {
  return (
    <View style={[styles.neomorphicView, style]} {...props}>
      {children}
    </View>
  );
}

export function NeomorphicInput({ style, ...props }: TextInputProps) {
  return (
    <TextInput
      style={[styles.neomorphicInput, style]}
      placeholderTextColor="#A09090"
      {...props}
    />
  );
}

interface NeomorphicButtonProps extends TouchableOpacityProps {
  title: string;
}

export function NeomorphicButton({ style, title, ...props }: NeomorphicButtonProps) {
  return (
    <TouchableOpacity style={[styles.neomorphicButton, style]} activeOpacity={0.7} {...props}>
      <Text style={styles.neomorphicButtonText}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  neomorphicView: {
    backgroundColor: Colors.light.background,
    borderRadius: 20,
    shadowColor: Colors.light.shadowDark,
    shadowOffset: {
      width: 4,
      height: 4,
    },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  neomorphicInput: {
    backgroundColor: '#EADCDC', // Slightly darker than background for inset look
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 15,
    fontSize: 14,
    color: Colors.light.text,
    // Simulate inner shadow with top/left dark border, bottom/right light border
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderTopColor: '#D3C5C5',
    borderLeftColor: '#D3C5C5',
    borderBottomColor: '#FFFFFF',
    borderRightColor: '#FFFFFF',
  },
  neomorphicButton: {
    backgroundColor: '#FF9B9B',
    borderRadius: 25,
    paddingVertical: 15,
    paddingHorizontal: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D87A7A', // darker shadow for button
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
  },
  neomorphicButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
