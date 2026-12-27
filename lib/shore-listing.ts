import type { CancellationRule, Property, UnitType } from '@/types/erp';

export interface ListingGap {
  text: string;
  tab: 'details' | 'unit-types' | 'photos';
}

/** What still has to be filled in before guests can see a property in the Shore app. */
export function shoreListingGaps(property: Property, unitTypes: UnitType[]): ListingGap[] {
  const details = (text: string): ListingGap => ({ text, tab: 'details' });
  const bookable = unitTypes.filter((type) => type.status === 'Active' && type.baseRate > 0);
  const undescribed = property.photos.filter((photo) => !photo.description || !photo.credit).length;

  return [
    ...(property.status === 'Under Renovation' ? [details('Change the status from Under Renovation')] : []),
    ...(property.description ? [] : [details('Write a description')]),
    ...(property.address ? [] : [details('Add the full address')]),
    ...(property.stateCode ? [] : [details('Choose the state')]),
    ...(property.cancellationRules.length ? [] : [details('Set the cancellation terms')]),
    ...(bookable.length ? [] : [{ text: 'Add a unit type with its price', tab: 'unit-types' as const }]),
    // Shore offers a unit only when it knows how many adults and children may stay.
    ...bookable
      .filter((type) => type.maxAdults === null || type.maxChildren === null)
      .map((type) => ({ text: `Set guest limits for ${type.name}`, tab: 'unit-types' as const })),
    ...(property.photos.length ? [] : [{ text: 'Add photos', tab: 'photos' as const }]),
    ...(undescribed
      ? [{ text: `Describe ${undescribed} photo${undescribed === 1 ? '' : 's'}`, tab: 'photos' as const }]
      : []),
  ];
}

/** The cancellation terms as guests will read them. */
export function cancellationText(rules: CancellationRule[]) {
  const refunds = rules.filter((rule) => rule.refundPercent > 0);
  if (rules.length === 0) return '';
  if (refunds.length === 0) return 'No refunds.';

  const sentences = refunds.map(({ daysBefore, refundPercent }) => {
    const refund = refundPercent === 100 ? 'Full refund' : `${refundPercent}% refund`;
    const until =
      daysBefore === 0
        ? 'the day of arrival'
        : `${daysBefore} day${daysBefore === 1 ? '' : 's'} before arrival`;
    return `${refund} up to ${until}.`;
  });
  const endsBeforeArrival = refunds[refunds.length - 1].daysBefore > 0;
  return [...sentences, ...(endsBeforeArrival ? ['No refund after that.'] : [])].join(' ');
}
