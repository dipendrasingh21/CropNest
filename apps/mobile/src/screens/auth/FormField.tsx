import React from "react";
import { StyleSheet, Text, TextInput, type TextInputProps, View } from "react-native";
import { authColors, authStyles } from "./AuthLayout";

interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
}

export function FormField({ label, error, ...inputProps }: FormFieldProps): React.ReactElement {
  return (
    <View style={authStyles.field}>
      <Text style={authStyles.fieldLabel}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={inputProps.accessibilityLabel ?? label}
        style={[authStyles.input, error ? authStyles.inputError : undefined]}
        placeholderTextColor={authColors.muted}
      />
      {error ? <Text style={authStyles.error}>{error}</Text> : null}
    </View>
  );
}

export const buttonStyles = StyleSheet.create({
  activity: { marginRight: 8 },
});
