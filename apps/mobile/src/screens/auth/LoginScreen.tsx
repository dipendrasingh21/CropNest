import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useMutation } from "@tanstack/react-query";
import { login, getAuthErrorMessage } from "../../auth";
import { loginSchema } from "@scs/validation";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../navigation/RootNavigator";
import { AuthLayout, authColors, authStyles } from "./AuthLayout";
import { FormField, buttonStyles } from "./FormField";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export function LoginScreen({ navigation }: Props): React.ReactElement {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const mutation = useMutation({ mutationFn: login });

  async function handleSubmit(): Promise<void> {
    const values = {
      email: email.trim(),
      password,
    };
    const result = loginSchema.safeParse(values);

    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setErrors({});
    try {
      await mutation.mutateAsync(result.data);
      setPassword("");
    } catch (error) {
      setErrors({ form: getAuthErrorMessage(error) });
      setPassword("");
    } finally {
      mutation.reset();
    }
  }

  return (
    <AuthLayout eyebrow="" title="CropNest" subtitle="Smart Rate Calculator">
      <FormField
        accessibilityLabel="Email"
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.email}
        keyboardType="email-address"
        label="Email"
        onChangeText={setEmail}
        placeholder="Enter your email"
        returnKeyType="next"
        textContentType="emailAddress"
        value={email}
      />
      <View style={styles.passwordField}>
        <View style={styles.passwordLabelRow}>
          <Text style={authStyles.fieldLabel}>Password</Text>
          <Pressable
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
            accessibilityRole="button"
            onPress={() => setShowPassword((visible) => !visible)}
            style={styles.visibilityToggle}
          >
            <Text style={styles.visibilityText}>{showPassword ? "Hide" : "Show"}</Text>
          </Pressable>
        </View>
        <TextInput
          accessibilityLabel="Password"
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setPassword}
          placeholder="Enter your password"
          placeholderTextColor={authColors.muted}
          returnKeyType="done"
          secureTextEntry={!showPassword}
          style={[authStyles.input, errors.password ? authStyles.inputError : undefined]}
          textContentType="password"
          value={password}
        />
        {errors.password ? <Text style={authStyles.error}>{errors.password}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          Alert.alert(
            "Password reset unavailable",
            "Password recovery is not configured on this server yet. Contact your administrator for help.",
          )
        }
        style={styles.forgotPassword}
      >
        <Text style={authStyles.linkText}>Forgot password?</Text>
      </Pressable>
      {errors.form ? <Text style={authStyles.formError}>{errors.form}</Text> : null}
      <Pressable
        accessibilityLabel="Sign in"
        accessibilityRole="button"
        accessibilityState={{ disabled: mutation.isPending }}
        disabled={mutation.isPending}
        onPress={() => void handleSubmit()}
        style={[styles.primaryButton, mutation.isPending ? authStyles.buttonDisabled : undefined]}
      >
        {mutation.isPending ? (
          <ActivityIndicator color={authColors.white} style={buttonStyles.activity} />
        ) : null}
        <Text style={styles.primaryButtonText}>
          {mutation.isPending ? "Signing in..." : "Log in"}
        </Text>
      </Pressable>
      <View style={styles.registerLink}>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate("Register")}
          style={authStyles.linkButton}
        >
          <Text style={authStyles.linkText}>Create your account</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  passwordField: {
    marginBottom: 4,
  },
  passwordLabelRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  visibilityToggle: {
    marginBottom: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  visibilityText: {
    color: authColors.tealDark,
    fontSize: 13,
    fontWeight: "700",
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginBottom: 16,
    marginTop: 4,
    paddingVertical: 4,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: authColors.teal,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 2,
    minHeight: 58,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: authColors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  registerLink: {
    marginTop: 2,
  },
});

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
