import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCreateReviewMutation, useFacilityReviewsQuery } from "../../hooks/reviews";
import { authColors, authStyles } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
} from "./FarmerUi";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "FacilityReviews">;

export function FacilityReviewsScreen({ route }: Props): React.ReactElement {
  const { facilityId, facilityName } = route.params;
  const reviewsQuery = useFacilityReviewsQuery(facilityId);
  const createMutation = useCreateReviewMutation();

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

  const handleSubmitReview = async () => {
    setSubmitError(null);
    setSubmitSuccess(false);

    try {
      await createMutation.mutateAsync({
        facilityId,
        rating,
        comment: comment.trim() || undefined,
      });
      setSubmitSuccess(true);
      setComment("");
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } }; message?: string };
      const message =
        errorObj.response?.data?.message ||
        errorObj.message ||
        "Failed to submit review. Ensure you have an active or completed booking.";
      setSubmitError(message);
    }
  };

  if (reviewsQuery.isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  if (reviewsQuery.isError) {
    return (
      <FarmerScreen>
        <FarmerError message="Unable to load reviews for this facility." />
      </FarmerScreen>
    );
  }

  const reviewData = reviewsQuery.data;
  const items = reviewData?.items ?? [];
  const averageRating = reviewData?.averageRating;
  const total = reviewData?.total ?? 0;

  // Calculate rating distribution from items
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  items.forEach((item) => {
    if (item.rating >= 1 && item.rating <= 5) {
      distribution[item.rating as 1 | 2 | 3 | 4 | 5] += 1;
    }
  });

  return (
    <FarmerScreen>
      <FarmerTitle
        title={facilityName ? `${facilityName} Reviews` : "Facility Reviews"}
        subtitle="Verified ratings and feedback from farmers"
      />

      {/* Rating Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryMain}>
          <Text style={styles.summaryRating}>
            {averageRating != null && Number(averageRating) > 0
              ? Number(averageRating).toFixed(1)
              : total > 0
                ? (items.reduce((sum, it) => sum + it.rating, 0) / (items.length || 1)).toFixed(1)
                : "N/A"}
          </Text>
          <Text style={styles.summaryStars}>
            {"★".repeat(Math.min(5, Math.max(0, Math.round(Number(averageRating ?? 0)))))}
            {"☆".repeat(
              Math.max(0, 5 - Math.min(5, Math.max(0, Math.round(Number(averageRating ?? 0))))),
            )}
          </Text>
          <Text style={styles.summaryCount}>
            {total} {total === 1 ? "review" : "reviews"}
          </Text>
        </View>
        <View style={styles.distributionBlock}>
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const count = distribution[star];
            const pct = items.length > 0 ? (count / items.length) * 100 : 0;
            return (
              <View key={star} style={styles.distRow}>
                <Text style={styles.distLabel}>{star}★</Text>
                <View style={styles.distBarBg}>
                  <View style={[styles.distBarFill, { width: `${pct}%` }]} />
                </View>
                <Text style={styles.distCount}>{count}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Write a Review Card */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Write a Review</Text>
        <Text style={styles.subtitleMuted}>
          Only farmers with confirmed or completed bookings at this facility can leave a review.
        </Text>

        <Text style={styles.fieldLabel}>Rating (1 to 5 Stars)</Text>
        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Pressable
              key={star}
              accessibilityRole="button"
              onPress={() => setRating(star)}
              style={[styles.starBtn, rating >= star ? styles.starBtnActive : null]}
            >
              <Text style={[styles.starBtnText, rating >= star ? styles.starTextActive : null]}>
                ★ {star}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>Feedback / Comments (Optional)</Text>
        <TextInput
          multiline
          numberOfLines={3}
          onChangeText={setComment}
          placeholder="Share your experience regarding facility temperature, security, hygiene, or staff..."
          placeholderTextColor={authColors.muted}
          style={[authStyles.input, styles.textArea]}
          value={comment}
        />

        {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}
        {submitSuccess ? (
          <Text style={styles.successText}>Thank you! Your review has been published.</Text>
        ) : null}

        <FarmerButton
          disabled={createMutation.isPending}
          label={createMutation.isPending ? "Submitting..." : "Submit Review"}
          onPress={handleSubmitReview}
        />
      </View>

      {/* Existing Reviews List */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>All Reviews ({items.length})</Text>
        {items.length === 0 ? (
          <FarmerEmpty message="No reviews yet for this facility. Be the first to review!" />
        ) : (
          items.map((r) => (
            <View key={r.id} style={styles.reviewItem}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewerName}>{r.reviewerName ?? "Verified Farmer"}</Text>
                <Text style={styles.reviewDate}>{new Date(r.createdAt).toLocaleDateString()}</Text>
              </View>
              <Text style={styles.reviewStars}>
                {"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)} ({r.rating}/5)
              </Text>
              {r.comment ? <Text style={styles.reviewComment}>{r.comment}</Text> : null}
            </View>
          ))
        )}
      </View>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginBottom: 18,
    padding: 16,
  },
  summaryCard: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginBottom: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  summaryMain: {
    alignItems: "center",
    paddingRight: 20,
    borderRightWidth: 1,
    borderRightColor: authColors.surface,
  },
  summaryRating: {
    fontSize: 36,
    fontWeight: "800",
    color: authColors.ink,
  },
  summaryStars: {
    fontSize: 16,
    color: "#eab308",
    marginTop: 2,
  },
  summaryCount: {
    fontSize: 12,
    color: authColors.muted,
    marginTop: 4,
    fontWeight: "600",
  },
  distributionBlock: {
    flex: 1,
    paddingLeft: 16,
  },
  distRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 2,
  },
  distLabel: {
    fontSize: 11,
    color: authColors.muted,
    width: 24,
    fontWeight: "600",
  },
  distBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: authColors.surface,
    borderRadius: 3,
    marginHorizontal: 8,
    overflow: "hidden",
  },
  distBarFill: {
    height: 6,
    backgroundColor: "#eab308",
    borderRadius: 3,
  },
  distCount: {
    fontSize: 11,
    color: authColors.muted,
    width: 20,
    textAlign: "right",
  },
  sectionTitle: {
    color: authColors.ink,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 4,
  },
  subtitleMuted: {
    color: authColors.muted,
    fontSize: 13,
    marginBottom: 14,
    lineHeight: 18,
  },
  fieldLabel: {
    color: authColors.ink,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 6,
    marginTop: 8,
  },
  starRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  starBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: authColors.muted,
  },
  starBtnActive: {
    backgroundColor: "#fef08a",
    borderColor: "#eab308",
  },
  starBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: authColors.muted,
  },
  starTextActive: {
    color: "#854d0e",
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
    marginBottom: 12,
  },
  errorText: {
    color: "#dc2626",
    fontSize: 13,
    marginBottom: 10,
    fontWeight: "600",
  },
  successText: {
    color: "#16a34a",
    fontSize: 13,
    marginBottom: 10,
    fontWeight: "600",
  },
  reviewItem: {
    borderBottomWidth: 1,
    borderBottomColor: authColors.surface,
    paddingVertical: 12,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  reviewerName: {
    fontSize: 14,
    fontWeight: "700",
    color: authColors.ink,
  },
  reviewDate: {
    fontSize: 12,
    color: authColors.muted,
  },
  reviewStars: {
    fontSize: 14,
    color: "#eab308",
    marginBottom: 4,
  },
  reviewComment: {
    fontSize: 13,
    color: authColors.ink,
    lineHeight: 18,
  },
});
