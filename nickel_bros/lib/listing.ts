import {
  ListingEditorValue,
  emptyListingValue,
} from "@/components/listing/ListingEditorForm";
import { ContentStatus, House, text as localText, toLocalized } from "./types";

/** Strip currency symbols and separators from a typed price. */
const toNumber = (input: string): number => {
  const cleaned = input.replace(/[^0-9.]/g, "");
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : 0;
};

/** Server document -> the listing form's own state. */
export function houseToEditorValue(house: House): ListingEditorValue {
  const city = house.currentLocation?.city ?? "";
  const province = house.currentLocation?.province ?? "";

  return {
    ...emptyListingValue(),
    name: localText(house.title),
    price: house.price ? String(house.price) : "",
    location: [city, province].filter(Boolean).join(", "),
    localOffice: house.localOffice ?? "",
    region: house.region ?? "",
    bannerTagId:
      typeof house.bannerTag === "object" && house.bannerTag
        ? house.bannerTag._id
        : (house.bannerTag ?? ""),
    dimensions: house.specs?.dimensions ?? "",
    squareFootage: house.squareFeet ? String(house.squareFeet) : "",
    bedrooms: house.bedrooms != null ? String(house.bedrooms) : "",
    bathrooms: house.bathrooms != null ? String(house.bathrooms) : "",
    style: house.specs?.style ?? "",
    floors: house.specs?.floors ?? "",
    windows: house.specs?.windows ?? "",
    heatType: house.specs?.heatType ?? "",
    roof: house.specs?.roof ?? "",
    exterior: house.specs?.exterior ?? "",
    description: localText(house.description),
    additionalInfo: localText(house.additionalInfo),
    youtubeLink: house.videoUrl ?? "",
    customFields: (house.customFields ?? []).map((row, index) => ({
      id: `${index}`,
      label: row.label,
      value: row.value,
    })),
    gallery: house.gallery ?? (house.thumbnail ? [house.thumbnail] : []),
  };
}

/**
 * Listing form state -> the body `POST`/`PATCH /houses` expects.
 *
 * `status` is passed in rather than derived, because the two save buttons
 * ("Save Listing" and "Save to drafts") differ only in that field.
 */
export function editorValueToHousePayload(
  value: ListingEditorValue,
  status: ContentStatus
) {
  // "Vancouver, BC" -> city + province; anything else stays in city.
  const [city, province] = value.location.split(",").map((part) => part.trim());

  return {
    title: toLocalized(value.name.trim()),
    description: toLocalized(value.description.trim()),
    excerpt: toLocalized(value.description.trim().slice(0, 240)),
    additionalInfo: toLocalized(value.additionalInfo.trim()),
    price: toNumber(value.price),
    status,
    region: value.region,
    localOffice: value.localOffice.trim(),
    bannerTag: value.bannerTagId || undefined,
    bedrooms: toNumber(value.bedrooms),
    bathrooms: toNumber(value.bathrooms),
    squareFeet: toNumber(value.squareFootage),
    // Dotted paths, not a `currentLocation` object: an object would replace
    // the whole sub-document and silently drop the map pin (lat/lng) that the
    // Map Points screen set. Mongoose accepts these on create and update.
    "currentLocation.city": city ?? "",
    "currentLocation.province": province ?? "",
    specs: {
      dimensions: value.dimensions.trim(),
      style: value.style.trim(),
      floors: value.floors.trim(),
      windows: value.windows.trim(),
      heatType: value.heatType.trim(),
      roof: value.roof.trim(),
      exterior: value.exterior.trim(),
    },
    customFields: value.customFields
      .filter((row) => row.label.trim() || row.value.trim())
      .map((row) => ({ label: row.label.trim(), value: row.value.trim() })),
    videoUrl: value.youtubeLink.trim(),
    // The first uploaded photo doubles as the list/print thumbnail.
    thumbnail: value.gallery[0],
    gallery: value.gallery,
  };
}
