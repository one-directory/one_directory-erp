import type { CancellationRule, PhotoCategory, Property, UnitType } from '@/types/erp';
import {
  FieldError,
  choice,
  clockTime,
  email,
  flag,
  readFields,
  required,
  rupees,
  text,
  wholeNumber,
  wordList,
  type Reader,
} from '@/lib/fields';

export const PROPERTY_TYPES: Property['type'][] = [
  'Hotel',
  'Resort',
  'Beach Resort',
  'Homestay',
  'Villa',
  'Apartments',
  'Camp / Cottages',
  'Riverside Stay',
  'Resort / Stay',
];

export const PROPERTY_STATUSES: Property['status'][] = ['Active', 'Under Renovation', 'Seasonal Pause'];

export const UNIT_TYPE_STATUSES: UnitType['status'][] = ['Active', 'Inactive'];

export const PHOTO_CATEGORIES: PhotoCategory[] = [
  'Exterior',
  'Bedrooms',
  'Bathrooms',
  'Pool',
  'Dining',
  'Kitchen',
  'Garden',
  'Surroundings',
  'Facilities',
];

/** GST state codes, the first two digits of a GSTIN. They decide which GST an invoice carries. */
export const GST_STATES: Record<string, string> = {
  '35': 'Andaman and Nicobar Islands',
  '37': 'Andhra Pradesh',
  '12': 'Arunachal Pradesh',
  '18': 'Assam',
  '10': 'Bihar',
  '04': 'Chandigarh',
  '22': 'Chhattisgarh',
  '26': 'Dadra and Nagar Haveli and Daman and Diu',
  '07': 'Delhi',
  '30': 'Goa',
  '24': 'Gujarat',
  '06': 'Haryana',
  '02': 'Himachal Pradesh',
  '01': 'Jammu and Kashmir',
  '20': 'Jharkhand',
  '29': 'Karnataka',
  '32': 'Kerala',
  '38': 'Ladakh',
  '31': 'Lakshadweep',
  '23': 'Madhya Pradesh',
  '27': 'Maharashtra',
  '14': 'Manipur',
  '17': 'Meghalaya',
  '15': 'Mizoram',
  '13': 'Nagaland',
  '21': 'Odisha',
  '34': 'Puducherry',
  '03': 'Punjab',
  '08': 'Rajasthan',
  '11': 'Sikkim',
  '33': 'Tamil Nadu',
  '36': 'Telangana',
  '16': 'Tripura',
  '09': 'Uttar Pradesh',
  '05': 'Uttarakhand',
  '19': 'West Bengal',
};

// The first 17 are the Shore app's filters, spelled its way, so that guests who filter by one
// find the property.
export const PROPERTY_AMENITIES = [
  'Swimming pool',
  'Private pool',
  'Air conditioning',
  'Wi-Fi',
  'Parking',
  'Kitchen',
  'Group dining',
  'Party hall',
  'Campfire',
  'Beach access',
  'Pet-friendly',
  'Accessible facilities',
  'Direct beach access',
  'Sea view',
  'River view',
  'Private outdoor space',
  'Fishing activities',
  'Mountain view',
  'Restaurant',
  'Bar',
  'Gym',
  'Spa',
  'Laundry',
  'Room service',
  'Airport transfer',
  'Trekking',
  'Cycling',
  'Kayaking',
];

export const UNIT_AMENITIES = [
  'Air conditioning',
  'Wi-Fi',
  'En-suite bathroom',
  'Hot water',
  'TV',
  'Balcony',
  'Sea view',
  'River view',
  'Kitchen',
  'Private pool',
  'Private outdoor space',
  'Accessible facilities',
];

const amenityKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const AMENITY_NAMES = new Map([
  ...[...PROPERTY_AMENITIES, ...UNIT_AMENITIES].map((name) => [amenityKey(name), name] as const),
  ['ac', 'Air conditioning'],
  ['bonfirearea', 'Campfire'],
]);

/** The usual spelling of an amenity: "WiFi" and "wifi" both become "Wi-Fi". */
export function amenityName(name: string) {
  const typed = name.trim();
  return AMENITY_NAMES.get(amenityKey(typed)) ?? typed.charAt(0).toUpperCase() + typed.slice(1);
}

const amenities: Reader<string[]> = (value) => [
  ...new Set(wordList('Amenities')(value).map(amenityName)),
];

const postalCode: Reader<string> = (value) => {
  const result = text('The PIN code', 20)(value).replace(/\s/g, '');
  if (result && !/^[1-9]\d{5}$/.test(result)) {
    throw new FieldError('A PIN code has 6 digits, such as 581326.');
  }
  return result;
};

const mapPin: Reader<{ latitude: number | null; longitude: number | null }> = (value) => {
  const typed = text('The map location', 80)(value);
  if (!typed) return { latitude: null, longitude: null };
  const numbers = typed.split(/[\s,]+/).map(Number);
  const [latitude, longitude] = numbers;
  // Only India is accepted, which also catches the two numbers pasted the wrong way round.
  const inIndia = latitude >= 6 && latitude <= 38 && longitude >= 68 && longitude <= 98;
  if (numbers.length !== 2 || !inIndia) {
    throw new FieldError('Paste both numbers from Google Maps, such as 14.5479, 74.3188.');
  }
  return { latitude, longitude };
};

const cancellationRules: Reader<CancellationRule[]> = (value) => {
  const rules = (Array.isArray(value) ? value : []).map((rule) => ({
    daysBefore: required(wholeNumber('Days before arrival', 0, 365), 'Enter the days for each step.')(
      rule?.daysBefore
    ),
    refundPercent: required(wholeNumber('The refund', 0, 100), 'Enter the refund for each step.')(
      rule?.refundPercent
    ),
  }));
  if (rules.length > 10) throw new FieldError('Use up to 10 cancellation steps.');
  rules.sort((a, b) => b.daysBefore - a.daysBefore);
  rules.forEach((rule, index) => {
    const earlier = rules[index - 1];
    if (earlier?.daysBefore === rule.daysBefore) {
      throw new FieldError(`Two steps are both for ${rule.daysBefore} days. Remove one.`);
    }
    if (earlier && earlier.refundPercent < rule.refundPercent) {
      throw new FieldError('Cancelling later can’t give a bigger refund than cancelling early.');
    }
  });
  return rules;
};

export const PROPERTY_FIELDS = {
  name: required(text('The property name', 120), 'Enter the property name.'),
  type: choice(PROPERTY_TYPES, 'Choose the property type.'),
  status: choice(PROPERTY_STATUSES, 'Choose the status.'),
  description: text('The description', 5000),
  location: required(text('The location', 160), 'Enter the town and state.'),
  address: text('The address', 400),
  postalCode,
  stateCode: choice(['', ...Object.keys(GST_STATES)], 'Choose the state from the list.'),
  mapPin,
  contact: text('The contact number', 60),
  checkInTime: clockTime,
  checkOutTime: clockTime,
  cancellationRules,
  houseRules: text('The house rules', 4000),
  amenities,
  ownerName: required(text('The owner name', 120), 'Enter the owner’s name.'),
  ownerEmail: email,
  ownerPhone: text('The owner’s phone number', 60),
  showInApp: flag,
};

const UNIT_TYPE_BASICS = {
  name: required(text('The unit type name', 80), 'Enter the unit type name.'),
  baseRate: required(rupees('The price', 1_000_000), 'Enter the price per night.'),
  capacity: required(wholeNumber('Guests', 1, 50), 'Enter how many guests can stay.'),
  bedConfiguration: required(text('The beds', 160), 'Enter the beds, such as 1 king bed.'),
};

/** The units that can be added together with a new property. */
export const FIRST_UNITS_FIELDS = {
  ...UNIT_TYPE_BASICS,
  count: required(wholeNumber('The number of units', 1, 200), 'Enter how many units there are.'),
};

const UNIT_TYPE_FIELDS = {
  ...UNIT_TYPE_BASICS,
  maxAdults: wholeNumber('Adults', 1, 50),
  maxChildren: wholeNumber('Children', 0, 50),
  bedrooms: wholeNumber('Bedrooms', 0, 50),
  bathrooms: wholeNumber('Bathrooms', 0, 50),
  amenities,
  status: choice(UNIT_TYPE_STATUSES, 'Choose whether guests can book it.'),
};

/** Reads a unit type, and checks that its adult and child limits fit the guests it sleeps. */
export function readUnitType(body: Record<string, unknown>) {
  const { data, errors } = readFields(UNIT_TYPE_FIELDS, body);
  for (const limit of ['maxAdults', 'maxChildren'] as const) {
    if ((data[limit] ?? 0) > data.capacity) {
      errors[limit] = `This unit sleeps ${data.capacity}, so this can’t be more.`;
    }
  }
  return { data, errors };
}

/** What a unit is called until it gets a name of its own. */
export const unitName = (typeName: string, number: string) => `${typeName} ${number}`;

interface UnitNames {
  unitTypeName: string;
  number: string;
  name: string;
}

/** The name staff gave a unit, or nothing when it is only called after its type and number. */
export const ownUnitName = ({ unitTypeName, number, name }: UnitNames) =>
  name === unitName(unitTypeName, number) ? '' : name;

/** A unit's names after a change. Without a name of its own, it is called after the new ones. */
export function renameUnit(unit: UnitNames, changes: Partial<UnitNames>): UnitNames {
  const { unitTypeName, number } = { ...unit, ...changes };
  const name = changes.name ?? ownUnitName(unit);
  return { unitTypeName, number, name: name || unitName(unitTypeName, number) };
}

export const UNIT_FIELDS = {
  number: required(text('The unit number', 30), 'Enter the unit number.'),
  name: text('The unit name', 80),
  floor: text('The floor', 60),
  unitTypeId: required(text('The unit type', 60), 'Choose the unit type.'),
};

export const PHOTO_FIELDS = {
  description: required(text('The description', 300), 'Describe the photo.'),
  credit: required(text('The credit', 120), 'Enter who took the photo.'),
  category: choice(['', ...PHOTO_CATEGORIES], 'Choose what the photo shows.'),
  unitTypeId: text('The unit type', 60),
};
