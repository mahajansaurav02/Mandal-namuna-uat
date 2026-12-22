/* eslint-disable prettier/prettier */
/* ------------------------------------------------------------------ */
/*  Shared role helpers used by reports and RoleWiseLocationFilter     */
/* ------------------------------------------------------------------ */

export const ROLE_MANDAL = 'ROLE_MANDAL_ADHIKARI'
export const ROLE_TAHSIL = 'ROLE_TAHSHILDAR'
export const ROLE_SDO = 'ROLE_SDO'
// Backend's "Collector" login currently represents the DDE tier of the location matrix.
export const ROLE_DDE = 'ROLE_COLLECTOR'
// TODO: replace with the final DDC role name once backend confirms it (login not live yet)
export const ROLE_DDC = 'ROLE_DDC'
// TODO: replace with the final SC role name once backend confirms it (login not live yet)
export const ROLE_SC = 'ROLE_SC'

// Higher level = wider jurisdiction
export const ROLE_LEVEL = {
  MANDAL: 1,
  TAHSIL: 2,
  SDO: 3,
  DDC: 4,
  DDE: 4,
  SC: 5,
}

const LEVEL_BY_ROLE = {
  [ROLE_MANDAL]: ROLE_LEVEL.MANDAL,
  [ROLE_TAHSIL]: ROLE_LEVEL.TAHSIL,
  [ROLE_SDO]: ROLE_LEVEL.SDO,
  [ROLE_DDE]: ROLE_LEVEL.DDE,
  [ROLE_DDC]: ROLE_LEVEL.DDC,
  [ROLE_SC]: ROLE_LEVEL.SC,
}

/**
 * localStorage 'roles' is saved in two different formats in this app:
 *  - Login.js        -> raw value  (array coerced to "ROLE_A,ROLE_B" or a plain string)
 *  - Models/details  -> JSON.stringify(array)  ('["ROLE_A"]')
 * Normalise both into a clean string array.
 */
export const getUserRoles = () => {
  const raw = localStorage.getItem('roles')
  if (!raw) return []
  let list
  try {
    const parsed = JSON.parse(raw)
    list = Array.isArray(parsed) ? parsed : String(parsed).split(',')
  } catch (e) {
    list = raw.split(',')
  }
  return list
    .map((r) => String(r).replace(/[[\]"']/g, '').trim())
    .filter(Boolean)
}

/** Highest matching role wins; unknown / no role => mandal level. */
export const getRoleLevel = (roles = getUserRoles()) =>
  roles.reduce((max, r) => Math.max(max, LEVEL_BY_ROLE[r] || 0), 0) || ROLE_LEVEL.MANDAL

/* ------------------------------------------------------------------ */
/*  Marathi role labels, for display (e.g. My Account dropdown)        */
/* ------------------------------------------------------------------ */
export const ROLE_MARATHI_LABEL = {
  [ROLE_MANDAL]: 'मंडळ अधिकारी',
  [ROLE_SDO]: 'उपविभागीय अधिकारी',
  [ROLE_DDE]: 'जिल्हा अधिकारी',
  [ROLE_TAHSIL]: 'तहसीलदार',
  [ROLE_SC]: 'जमाबंदी आयुक्त',
  [ROLE_DDC]: 'विभागीय जिल्हाधिकारी',
}

/**
 * Highest-level matching role's Marathi label; falls back to मंडळ अधिकारी.
 * Picks the role string directly (not via a level -> role reverse lookup):
 * ROLE_DDE and ROLE_DDC share the same level (4), so deriving the role back
 * from the level alone would always resolve to whichever of the two comes
 * first in LEVEL_BY_ROLE, mislabeling the other.
 */
export const getMarathiRoleName = (roles = getUserRoles()) => {
  let bestRole = null
  let bestLevel = -1
  roles.forEach((r) => {
    const lvl = LEVEL_BY_ROLE[r] || 0
    if (lvl > bestLevel) {
      bestLevel = lvl
      bestRole = r
    }
  })
  return ROLE_MARATHI_LABEL[bestRole] || ROLE_MARATHI_LABEL[ROLE_MANDAL]
}

/* ------------------------------------------------------------------ */
/*  Role-wise leading location columns for report tables               */
/* ------------------------------------------------------------------ */
export const LOCATION_COLUMNS = [
  { key: 'divisionName', label: 'विभाग', minLevel: ROLE_LEVEL.SC },
  { key: 'districtName', label: 'जिल्हा', minLevel: ROLE_LEVEL.DDC },
  { key: 'subDivisionName', label: 'उपविभाग', minLevel: ROLE_LEVEL.SDO },
  { key: 'talukaName', label: 'तालुका', minLevel: ROLE_LEVEL.TAHSIL },
  { key: 'circleName', label: 'मंडळ', minLevel: ROLE_LEVEL.MANDAL },
  { key: 'sajjaName', label: 'साजा', minLevel: ROLE_LEVEL.MANDAL },
  { key: 'villageName', label: 'गाव', minLevel: ROLE_LEVEL.MANDAL },
]

export const getLocationColumns = (level = getRoleLevel()) =>
  LOCATION_COLUMNS.filter((c) => level >= c.minLevel)
