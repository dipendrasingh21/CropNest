import React, { useEffect, useState } from "react";
import { farmerProfileUpdateSchema } from "@scs/validation";
import { useFarmerProfileQuery, useUpdateFarmerProfileMutation } from "../../hooks/farmer";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerField,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

export function FarmerProfileScreen(): React.ReactElement {
  const query = useFarmerProfileQuery();
  const mutation = useUpdateFarmerProfileMutation();
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [totalLandArea, setTotalLandArea] = useState("");
  const [landUnit, setLandUnit] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (query.data) {
      setVillage(query.data.village ?? "");
      setDistrict(query.data.district ?? "");
      setState(query.data.state ?? "");
      setPincode(query.data.pincode ?? "");
      setTotalLandArea(query.data.totalLandArea ?? "");
      setLandUnit(query.data.landUnit ?? "");
    }
  }, [query.data]);

  if (query.isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  const profileIsMissing = query.error && (query.error as { status?: number }).status === 404;
  if (query.isError && query.error && !profileIsMissing) {
    return (
      <FarmerScreen>
        <FarmerError message={farmerErrorMessage(query.error)} />
      </FarmerScreen>
    );
  }

  async function save(): Promise<void> {
    const parsed = farmerProfileUpdateSchema.safeParse({
      village: village || undefined,
      district: district || undefined,
      state: state || undefined,
      pincode: pincode || undefined,
      totalLandArea: totalLandArea || undefined,
      landUnit: landUnit || undefined,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check the profile details.");
      return;
    }
    setFormError("");
    await mutation
      .mutateAsync(parsed.data)
      .catch((error: unknown) => setFormError(farmerErrorMessage(error)));
  }

  return (
    <FarmerScreen>
      <FarmerTitle
        title="Farmer profile"
        subtitle="Keep your growing location and land information current."
      />
      {!query.data ? <FarmerEmpty message="Complete your profile to get started." /> : null}
      <FarmerField label="Village" onChangeText={setVillage} value={village} />
      <FarmerField label="District" onChangeText={setDistrict} value={district} />
      <FarmerField label="State" onChangeText={setState} value={state} />
      <FarmerField
        keyboardType="number-pad"
        label="Pincode"
        onChangeText={setPincode}
        value={pincode}
      />
      <FarmerField
        keyboardType="decimal-pad"
        label="Total land area"
        onChangeText={setTotalLandArea}
        value={totalLandArea}
      />
      <FarmerField
        label="Land unit"
        onChangeText={setLandUnit}
        placeholder="acre or hectare"
        value={landUnit}
      />
      {formError ? <FarmerError message={formError} /> : null}
      <FarmerButton
        disabled={mutation.isPending}
        label="Save profile"
        onPress={() => void save()}
      />
    </FarmerScreen>
  );
}
