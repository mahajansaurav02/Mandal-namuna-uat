// src/hooks/useModel.js
// Drop-in replacement for Umi's useModel that reads from localStorage.

const safeParse = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined || raw === '') return fallback;
    return JSON.parse(raw);
  } catch (e) {
    // If the value is a plain string (not JSON), return it as-is
    return localStorage.getItem(key) ?? fallback;
  }
};

const getString = (key, fallback = '') => {
  const value = localStorage.getItem(key);
  return value === null ? fallback : value;
};

export const useModel = (namespace) => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {};
  }

  if (namespace === 'details') {
    return {
      fullName: getString('fullName'),
      servarthId: getString('servarthId'),
      districtCode: getString('districtCode'),
      districtName: getString('districtName'),
      talukaCode: getString('talukaCode'),
      talukaName: getString('talukaName'),
      marathiName: getString('marathiName'),
      desg: getString('desg'),
      echDbName: getString('echDbName'),
      echSchemaName: getString('echSchemaName'),
      mhrDbName: getString('mhrDbName'),
      mhrSchemaName: getString('mhrSchemaName'),
      echHost: getString('echHost'),
      mhrHost: getString('mhrHost'),

      // Arrays / objects stored as JSON strings
      revenueYear: safeParse('revenueYear', []),
      villageForInspection: safeParse('villageForInspection', []),
      villageList: safeParse('villageList', []),
      challanHeads: safeParse('challanHeads', []),
      selectedVillageData: safeParse('selectedVillageData', []),
      selectedRevenueYear: getString('selectedRevenueYear'),

      // Roles stored as a processed string
      roles: safeParse('roles', null) ?? getString('roles'),
    };
  }

  if (namespace === 'Auth') {
    return {
      token: getString('token'),
      roles: safeParse('roles', null) ?? getString('roles'),
      fullName: getString('fullName'),
      servarthId: getString('servarthId'),
    };
  }

  // Unknown namespace
  return {};
};

export default useModel;