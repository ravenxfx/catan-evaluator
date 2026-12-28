// Shown publicly in the legal notice and the privacy policy.
// Fill in all four. The live site does not build while one of them is empty.
export const OWNER = {
  name: "",
  street: "", // street and number, no post office box
  city: "", // postcode and city
  email: "",
};

export const missingOwnerFields = () =>
  (Object.keys(OWNER) as (keyof typeof OWNER)[]).filter((k) => OWNER[k].trim() === "");
