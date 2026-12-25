import ListingForm from "@/components/dashboard/listing-form";

export const metadata = {
  title: "Create listing",
  description: "Create a new listing for the Bechedaw marketplace.",
};

export default function CreateListingPage() {
  return <ListingForm mode="create" />;
}
