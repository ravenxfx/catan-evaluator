// Shown publicly in the legal notice and the privacy policy.
// While any of the four is empty, the legal notice is hidden and the privacy policy leaves out the contact details.
export const OWNER = {
  name: "",
  street: "", // street and number, no post office box
  city: "", // postcode and city
  email: "",
};

export const OWNER_COMPLETE = Object.values(OWNER).every((v) => v.trim() !== "");
