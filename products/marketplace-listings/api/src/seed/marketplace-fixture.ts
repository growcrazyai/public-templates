import type { Enquiry } from "../enquiries/schema.js";
import type { Listing } from "../listings/schema.js";
import type { Seller } from "../sellers/schema.js";

export const sellers: Seller[] = [
  ["Mara Wood", "mara-restores", "Restored chairs, stools, and small tables chosen for sound joinery.", "Bristol", 4.9, 38],
  ["Tom Vale", "vale-lights", "Rewired desk and reading lights, tested and ready for another room.", "Leeds", 4.8, 24],
  ["Nadia Khan", "signal-room", "Serviceable speakers, turntables, and compact listening equipment.", "Manchester", 4.7, 51],
  ["Eli Brooks", "north-trail", "Used outdoor kit with wear described plainly and photographed closely.", "Sheffield", 4.9, 66],
  ["Rina Moss", "small-press-tools", "Printmaking and bookbinding tools from a working shared studio.", "London", 4.6, 19],
  ["Cal Mercer", "found-and-fixed", "Useful household pieces repaired in a small workshop by the coast.", "Brighton", 4.8, 43],
].map(([name, handle, bio, location, ratingAverage, ratingCount], index) => ({
  id: objectId(0x75a000000000000000000000n + BigInt(index + 1)), name: String(name), handle: String(handle),
  bio: String(bio), location: String(location), imagePath: `/listings/seller-${(index % 3) + 1}.svg`,
  ratingAverage: Number(ratingAverage), ratingCount: Number(ratingCount), joinedAt: `2025-0${(index % 6) + 1}-12T09:00:00.000Z`,
}));

const listingRows = [
  ["Oak reading chair", "A low oak chair with a newly woven rush seat; two old peg repairs are visible under the arms.", "furniture", 18900],
  ["Anglepoise work lamp", "A cream steel task lamp, rewired with braided cable and fitted with a warm LED bulb.", "lighting", 7400],
  ["Walnut record stand", "A narrow solid-walnut stand sized for a turntable and roughly eighty records.", "furniture", 22600],
  ["Compact field recorder", "A two-channel recorder with windscreen, case, and a clean battery compartment.", "audio", 12800],
  ["Canvas ridge tent", "A repaired two-person cotton tent with poles, pegs, and a dry canvas storage bag.", "outdoors", 16500],
  ["Cast-iron book press", "A bench-top press with a smooth screw, 28 cm platen, and age-darkened paint.", "studio", 31200],
  ["Beech kitchen stool", "A steady turned-beech stool with a broad seat and scuffs left visible around the lower rail.", "furniture", 6200],
  ["Opal glass table light", "A small brass-base lamp with an intact opal shade and inline switch.", "lighting", 9800],
  ["Bookshelf speakers", "A matched pair of walnut-veneer speakers with refoamed drivers and cloth grilles.", "audio", 14800],
  ["Down sleeping bag", "A three-season bag, professionally cleaned, with one patched ember mark near the foot.", "outdoors", 11900],
  ["Lino cutting set", "Six sharpened palm tools, slipstone, and a canvas roll from a teaching studio.", "studio", 5400],
  ["Elm side table", "A compact elm table with a single drawer, cleaned runners, and an old ink mark on top.", "furniture", 13400],
  ["Green enamel pendant", "A 30 cm workshop shade with a new ceiling rose and two metres of black flex.", "lighting", 8600],
  ["Belt-drive turntable", "A serviced manual turntable with new belt, cartridge, felt mat, and dust cover.", "audio", 21300],
  ["Alpine day pack", "A 28-litre pack with sound zips, clean straps, and abrasion shown on the base.", "outdoors", 6800],
  ["Letterpress type case", "A shallow oak case with 48 clean compartments and its original brass pull.", "studio", 9200],
  ["Oak wall shelf", "A 90 cm oak shelf with hidden steel brackets and softened front edge.", "furniture", 7800],
  ["Ceramic reading lamp", "A hand-thrown stoneware base with linen shade and an earthed new fitting.", "lighting", 11200],
  ["Portable cassette deck", "A serviced deck with working meters, fresh belts, and line-out cable.", "audio", 9700],
  ["Camping stove set", "A compact liquid-fuel stove with pump, windshield, bottle, and field repair kit.", "outdoors", 8300],
  ["Tabletop etching press", "A geared A3 press with steel bed and felt blankets; collection only due to weight.", "studio", 42800],
  ["Pine blanket chest", "A scrubbed pine chest with working hinges, cedar lining, and no active woodworm.", "furniture", 15600],
  ["Clamp architect lamp", "A black twin-arm clamp lamp with firm springs and fresh insulated wiring.", "lighting", 6900],
  ["Integrated stereo amp", "A clean 40-watt amplifier with quiet controls and both speaker channels tested.", "audio", 17600],
  ["Wool camp blanket", "A dense striped wool blanket, washed, mended at one corner, and free of moth damage.", "outdoors", 7200],
  ["Bookbinding plough", "A brass-and-beech plough with a sharpened blade for trimming sewn text blocks.", "studio", 18500],
  ["Oak bedside cabinet", "A small oak cabinet with one shelf, new back panel, and original latch.", "furniture", 10400],
  ["Pleated paper floor lamp", "A tall ash frame with a newly folded paper shade and foot switch.", "lighting", 14900],
  ["Open-back headphones", "Reference headphones with new pads, straight cable, and measured channel balance.", "audio", 13200],
  ["Two-person cook kit", "Nested aluminium pans, kettle, two cups, and a cotton storage wrap.", "outdoors", 4600],
] as const;
const statuses = ["active", "active", "paused", "sold", "draft", "active", "sold"] as const;
export const listings: Listing[] = listingRows.map(([title, description, category, priceCents], index) => ({
  id: objectId(0x75b000000000000000000000n + BigInt(index + 1)), sellerId: sellers[index % sellers.length]!.id,
  title, description, category, priceCents, status: statuses[index % statuses.length]!,
  images: [{ path: `/listings/${category}.svg`, alt: `${title} photographed against a plain workshop wall` }],
  createdAt: `2026-08-${String((index % 24) + 1).padStart(2, "0")}T10:00:00.000Z`,
  updatedAt: `2026-09-0${(index % 3) + 1}T10:00:00.000Z`,
}));
const enquiryStatuses = ["accepted", "rejected", "pending", "pending", "rejected", "pending", "accepted", "pending", "rejected", "pending", "pending", "rejected"] as const;
export const enquiries: Enquiry[] = enquiryStatuses.map((status, index) => {
  const listing = status === "accepted" ? listings[index === 6 ? 10 : 3]! : listings[index + 1]!;
  return { id: objectId(0x75c000000000000000000000n + BigInt(index + 1)), listingId: listing.id, sellerId: listing.sellerId, listingTitle: listing.title,
    buyerName: ["Anya Reed", "Drew Cole", "Priya Sen", "Miles Grant"][index % 4]!, buyerEmail: `buyer${index + 1}@example.test`,
    message: "Could you confirm the condition shown in the final photograph and a collection window?", offerCents: Math.max(1000, listing.priceCents - (index % 3) * 500), status,
    createdAt: `2026-09-0${(index % 3) + 1}T11:00:00.000Z`, updatedAt: `2026-09-0${(index % 3) + 1}T11:00:00.000Z` };
});
export const marketplaceFixture = { revision: 1, sellers, listings, enquiries };
function objectId(value: bigint) { return value.toString(16).padStart(24, "0"); }
