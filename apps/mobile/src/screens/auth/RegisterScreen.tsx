import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { register, getAuthErrorMessage } from "../../auth";
import { registerSchema } from "@scs/validation";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../navigation/RootNavigator";
import { AuthLayout, authColors, authStyles } from "./AuthLayout";
import { FormField, buttonStyles } from "./FormField";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

export function RegisterScreen({ navigation }: Props): React.ReactElement {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const mutation = useMutation({ mutationFn: register });

  async function handleSubmit(): Promise<void> {
    const values = {
      name,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      password,
      confirmPassword,
    };
    const result = registerSchema.safeParse(values);

    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setErrors({});
    try {
      await mutation.mutateAsync(result.data);
      setPassword("");
      setConfirmPassword("");
      setSuccess(true);
    } catch (error) {
      setErrors({ form: getAuthErrorMessage(error) });
      setPassword("");
      setConfirmPassword("");
    } finally {
      mutation.reset();
    }
  }

  return (
    <AuthLayout
      eyebrow="Join the network"
      title="Create your account"
      subtitle="Set up access for your produce and storage operations."
    >
      <FormField
        autoCapitalize="words"
        error={errors.name}
        label="Full name"
        onChangeText={setName}
        placeholder="Your name"
        value={name}
      />
      <FormField
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.email}
        keyboardType="email-address"
        label="Email (optional)"
        onChangeText={setEmail}
        placeholder="you@example.com"
        value={email}
      />
      <FormField
        autoCapitalize="none"
        error={errors.phone}
        keyboardType="phone-pad"
        label="Phone (optional)"
        onChangeText={setPhone}
        placeholder="+919876543210"
        value={phone}
      />
      <FormField
        error={errors.password}
        label="Password"
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secureTextEntry
        textContentType="newPassword"
        value={password}
      />
      <FormField
        error={errors.confirmPassword}
        label="Confirm password"
        onChangeText={setConfirmPassword}
        placeholder="Repeat your password"
        secureTextEntry
        textContentType="newPassword"
        value={confirmPassword}
      />
      {errors.form ? <Text style={authStyles.formError}>{errors.form}</Text> : null}
      {success ? (
        <Text style={{ color: authColors.tealDark, fontSize: 14, marginBottom: 16 }}>
          Account created. Sign in to continue.
        </Text>
      ) : null}
      <Pressable
        accessibilityLabel="Create account"
        accessibilityRole="button"
        accessibilityState={{ disabled: mutation.isPending }}
        disabled={mutation.isPending}
        onPress={() => void handleSubmit()}
        style={[authStyles.button, mutation.isPending ? authStyles.buttonDisabled : undefined]}
      >
        {mutation.isPending ? (
          <ActivityIndicator color={authColors.white} style={buttonStyles.activity} />
        ) : null}
        <Text style={authStyles.buttonText}>
          {mutation.isPending ? "Creating..." : "Create account"}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate("Login")}
        style={authStyles.linkButton}
      >
        <Text style={authStyles.linkText}>Already have an account? Sign in</Text>
      </Pressable>
    </AuthLayout>
  );
}

function toFieldErrors(error: {
  issues: Array<{ path: PropertyKey[]; message: string }>;
}): Record<string, string> {
  return error.issues.reduce<Record<string, string>>((result, issue) => {
    const field = String(issue.path[0] ?? "form");
    if (!result[field]) {
      result[field] = issue.message;
    }
    return result;
  }, {});
}
