import type { Dispatch, SetStateAction } from 'react';
import { apiFetch } from '@/lib/api-client';
import { renameUnit } from '@/lib/property-fields';
import type { Property, PropertyPhoto, Unit, UnitType } from '@/types/erp';

/** A property the way the server sends it, together with its unit types and units. */
export type PropertyRecord = Property & { unitTypes: UnitType[]; units: Unit[] };

/** What the server saved, or a sentence that says why it didn't. */
export type SaveResult<T> = { saved: T; error?: undefined } | { saved?: undefined; error: string };

export type FormValues = Record<string, unknown>;
export type PropertyActions = ReturnType<typeof usePropertyActions>;

interface ScreenState {
  setProperties: Dispatch<SetStateAction<Property[]>>;
  setUnitTypes: Dispatch<SetStateAction<UnitType[]>>;
  setUnits: Dispatch<SetStateAction<Unit[]>>;
  setSelectedPropertyId: Dispatch<SetStateAction<string>>;
  /** Bookings, tasks and the like carry copies of names. These bring the ones on screen up to date. */
  renameProperty: (propertyId: string, name: string) => void;
  renameUnitType: (before: UnitType, name: string) => void;
  renumberUnit: (unitId: string, number: string) => void;
  showToast: (title: string, message?: string, type?: 'success' | 'error') => void;
  addAuditLog: (action: string, module: string, recordId: string, details: string) => void;
}

async function send<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  body?: FormValues | FormData
): Promise<SaveResult<T>> {
  try {
    const response = await apiFetch(
      url,
      body instanceof FormData
        ? { method, body }
        : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    );
    const answer = await response.json().catch(() => null);
    if (response.ok && answer?.success) return { saved: answer.data };
    return { error: answer?.error ?? 'The server could not save this. Try again in a moment.' };
  } catch {
    return { error: 'The server can’t be reached. Check your internet connection and try again.' };
  }
}

/**
 * Saving for properties, unit types, units and photos. The screens change only after the server
 * has saved, so nothing ever looks saved when it isn't.
 */
export function usePropertyActions(screen: ScreenState) {
  const { setProperties, setUnitTypes, setUnits, showToast, addAuditLog } = screen;

  const showProperty = (record: PropertyRecord) => {
    const others = <T extends { propertyId: string }>(list: T[]) =>
      list.filter((item) => item.propertyId !== record.id);
    setProperties((list) =>
      list.some((property) => property.id === record.id)
        ? list.map((property) => (property.id === record.id ? record : property))
        : [record, ...list]
    );
    setUnitTypes((list) => [...others(list), ...record.unitTypes]);
    setUnits((list) => [...others(list), ...record.units]);
  };

  /** Adds a property, or changes `before`. For a change, send only what is different. */
  const saveProperty = async (values: FormValues, before?: Property) => {
    const result = before
      ? await send<PropertyRecord>('PATCH', `/api/properties/${before.id}`, values)
      : await send<PropertyRecord>('POST', '/api/properties', values);
    if (result.saved) {
      const { id, name } = result.saved;
      showProperty(result.saved);
      if (before && before.name !== name) screen.renameProperty(id, name);
      addAuditLog(before ? 'UPDATE' : 'CREATE', 'Properties', id, `Property "${name}" saved.`);
      showToast(before ? 'Changes saved' : 'Property added', name);
    }
    return result;
  };

  const removeProperty = async (property: Property) => {
    const { error } = await send('DELETE', `/api/properties/${property.id}`);
    if (error) {
      showToast('Property not removed', error, 'error');
      return false;
    }
    setProperties((list) => list.filter((item) => item.id !== property.id));
    setUnitTypes((list) => list.filter((item) => item.propertyId !== property.id));
    setUnits((list) => list.filter((item) => item.propertyId !== property.id));
    screen.setSelectedPropertyId((current) => (current === property.id ? 'all' : current));
    addAuditLog('DELETE', 'Properties', property.id, `Property "${property.name}" removed.`);
    showToast('Property removed', `${property.name} is off your lists. Its bookings are kept.`);
    return true;
  };

  const restoreProperty = async (property: Property) => {
    const { saved, error } = await send<PropertyRecord>('PATCH', `/api/properties/${property.id}`, {
      removed: false,
    });
    if (!saved) {
      showToast('Property not restored', error, 'error');
      return false;
    }
    showProperty(saved);
    addAuditLog('UPDATE', 'Properties', saved.id, `Property "${saved.name}" restored.`);
    showToast('Property restored', saved.name);
    return true;
  };

  /** Adds a unit type, or changes `before`. Always send every detail. */
  const saveUnitType = async (propertyId: string, values: FormValues, before?: UnitType) => {
    const result = before
      ? await send<UnitType>('PUT', `/api/unit-types/${before.id}`, values)
      : await send<UnitType>('POST', '/api/unit-types', { ...values, propertyId });
    const { saved } = result;
    if (saved) {
      const { id, name } = saved;
      setUnitTypes((list) => (before ? list.map((type) => (type.id === id ? saved : type)) : [...list, saved]));
      if (before && before.name !== name) {
        setUnits((list) =>
          list.map((unit) =>
            unit.unitTypeId === id ? { ...unit, ...renameUnit(unit, { unitTypeName: name }) } : unit
          )
        );
        screen.renameUnitType(before, name);
      }
      addAuditLog(before ? 'UPDATE' : 'CREATE', 'Unit Types', id, `Unit type "${name}" saved.`);
      showToast(before ? 'Changes saved' : 'Unit type added', name);
    }
    return result;
  };

  const countUnits = (propertyId: string, change: 1 | -1) =>
    setProperties((list) =>
      list.map((property) =>
        property.id === propertyId
          ? { ...property, totalUnits: property.totalUnits + change }
          : property
      )
    );

  /** Adds a unit, or changes `before`. For a change, send only what is different. */
  const saveUnit = async (propertyId: string, values: FormValues, before?: Unit) => {
    const result = before
      ? await send<Unit>('PATCH', `/api/units/${before.id}`, values)
      : await send<Unit>('POST', '/api/units', { ...values, propertyId });
    const { saved } = result;
    if (saved) {
      const { id, number } = saved;
      setUnits((list) => (before ? list.map((unit) => (unit.id === id ? saved : unit)) : [...list, saved]));
      if (!before) countUnits(propertyId, 1);
      else if (before.number !== number) screen.renumberUnit(id, number);
      addAuditLog(before ? 'UPDATE' : 'CREATE', 'Units', id, `Unit ${number} saved.`);
      showToast(before ? 'Changes saved' : 'Unit added', `Unit ${number}`);
    }
    return result;
  };

  const removeUnit = async (unit: Unit) => {
    const { error } = await send('DELETE', `/api/units/${unit.id}`);
    if (error) {
      showToast('Unit not removed', error, 'error');
      return false;
    }
    setUnits((list) => list.filter((item) => item.id !== unit.id));
    countUnits(unit.propertyId, -1);
    addAuditLog('DELETE', 'Units', unit.id, `Unit ${unit.number} removed.`);
    showToast('Unit removed', `Unit ${unit.number}`);
    return true;
  };

  const changePhotos = (propertyId: string, change: (photos: PropertyPhoto[]) => PropertyPhoto[]) =>
    setProperties((list) =>
      list.map((property) =>
        property.id === propertyId ? { ...property, photos: change(property.photos) } : property
      )
    );

  const addPhoto = async (propertyId: string, full: Blob, small: Blob) => {
    const body = new FormData();
    body.append('full', full, 'full.jpg');
    body.append('small', small, 'small.jpg');
    const result = await send<PropertyPhoto>('POST', `/api/properties/${propertyId}/photos`, body);
    const { saved } = result;
    if (saved) changePhotos(propertyId, (photos) => [...photos, saved]);
    return result;
  };

  const savePhoto = async (propertyId: string, photoId: string, values: FormValues) => {
    const result = await send<PropertyPhoto>('PATCH', `/api/photos/${photoId}`, values);
    const { saved } = result;
    if (saved) {
      changePhotos(propertyId, (photos) => photos.map((photo) => (photo.id === photoId ? saved : photo)));
    }
    return result;
  };

  const deletePhoto = async (propertyId: string, photoId: string) => {
    const { error } = await send('DELETE', `/api/photos/${photoId}`);
    if (error) {
      showToast('Photo not deleted', error, 'error');
      return false;
    }
    changePhotos(propertyId, (photos) => photos.filter((photo) => photo.id !== photoId));
    showToast('Photo deleted');
    return true;
  };

  const orderPhotos = async (propertyId: string, photos: PropertyPhoto[]) => {
    const order = photos.map((photo) => photo.id);
    const { error } = await send('PUT', `/api/properties/${propertyId}/photos`, { order });
    if (error) showToast('Photo not moved', error, 'error');
    else changePhotos(propertyId, () => photos);
  };

  return {
    saveProperty,
    removeProperty,
    restoreProperty,
    saveUnitType,
    saveUnit,
    removeUnit,
    addPhoto,
    savePhoto,
    deletePhoto,
    orderPhotos,
  };
}
