"use client";

import { useParams } from "next/navigation";
import ListingForm from "@/components/dashboard/listing-form";

export default function EditListingPage() {
  const params = useParams();
  const listingId = params?.id;
  return <ListingForm key={listingId} mode="edit" listingId={listingId} />;
}
