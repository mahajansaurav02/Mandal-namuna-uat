/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useMemo } from 'react'
import { getRoleLevel, ROLE_LEVEL } from 'src/utils/roles'
import './VillageSelector.css'
import './RoleWiseLocationFilter.css'

/* ------------------------------------------------------------------ */
/*  Small presentational dropdown                                      */
/* ------------------------------------------------------------------ */
const FilterSelect = ({ label, name, value, options, onChange, disabled = false }) => (
  <div className={`co-filter ${disabled ? 'co-filter--disabled' : ''}`}>
    <label className="co-filter-label" htmlFor={`co-${name}`}>
      {label}
    </label>
    <div className="co-filter-control">
      <select
        id={`co-${name}`}
        className="co-filter-select"
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
      >
        <option value="">-- निवडा --</option>
        {options?.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <span className="co-filter-chevron" aria-hidden="true">▾</span>
    </div>
  </div>
)

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const readVillageData = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem('villageData'))
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.error('Error parsing villageData from localStorage:', err)
    return []
  }
}

// A village matches a filter when no filter is set, or when the village
// doesn't carry that field yet (e.g. districtCode — backend may add it later).
const matches = (v, field, value) =>
  !value || v[field] === undefined || v[field] === null || String(v[field]) === String(value)

const sortByLabel = (list) => list.sort((a, b) => String(a.label).localeCompare(String(b.label), 'mr'))

const uniqueOptions = (rows, codeKey, getLabel) => {
  const map = new Map()
  rows.forEach((v) => {
    const code = v[codeKey]
    if (code !== undefined && code !== null && code !== '' && !map.has(String(code))) {
      map.set(String(code), getLabel(v))
    }
  })
  return sortByLabel(Array.from(map.entries()).map(([value, label]) => ({ value, label })))
}

const labelOf = (options, value) => options.find((o) => String(o.value) === String(value))?.label || ''

const DEFAULT_REVENUE_YEARS = [
  { value: '2026-27', label: '2026-27' },
  { value: '2025-26', label: '2025-26' },
]

// Maharashtra's 6 revenue divisions. Static for now — no backend field/API yet.
const DIVISION_OPTIONS = [
  { value: 'KONKAN', label: 'कोकण' },
  { value: 'NASHIK', label: 'नाशिक' },
  { value: 'PUNE', label: 'पुणे' },
  { value: 'CHHATRAPATI_SAMBHAJINAGAR', label: 'छत्रपती संभाजीनगर' },
  { value: 'AMRAVATI', label: 'अमरावती' },
  { value: 'NAGPUR', label: 'नागपूर' },
]

// TODO: populate from backend once उपविभाग API / villageData field exists
const SUBDIVISION_OPTIONS = []

/* ------------------------------------------------------------------ */
/*  Role-wise Location Filter                                          */
/*                                                                     */
/*  Dropdowns enabled by role level (मंडळ/साजा/गाव always enabled):      */
/*    1 Mandal      : मंडळ, साजा, गाव                                   */
/*    2 Tahsildar   : + तालुका                                          */
/*    3 SDO         : + उपविभाग                                        */
/*    4 DDC / DDE   : + जिल्हा                                          */
/*    5 SC          : + विभाग                                          */
/*  Locked dropdowns show the logged-in user's own value.             */
/* ------------------------------------------------------------------ */
const RoleWiseLocationFilter = ({
  onChange,
  initialRevenueYear = '2026-27',
  showRevenueYear = true,
  revenueYearOptions = DEFAULT_REVENUE_YEARS,
  roleLevel,
  children,
}) => {
  const level = useMemo(() => roleLevel ?? getRoleLevel(), [roleLevel])
  const divisionEnabled = level >= ROLE_LEVEL.SC
  const districtEnabled = level >= ROLE_LEVEL.DDC
  const subDivisionEnabled = level >= ROLE_LEVEL.SDO
  const talukaEnabled = level >= ROLE_LEVEL.TAHSIL
  // मंडळ is select for every role in the matrix, including Mandal itself.
  const circleEnabled = true

  /* ---------------- Source data (login) ---------------- */
  const villageData = useMemo(readVillageData, [])
  const first = villageData[0] || {}

  const lsDistrictCode = localStorage.getItem('districtCode') || ''
  const lsDistrictName = localStorage.getItem('districtName') || ''
  const lsTalukaCode = localStorage.getItem('talukaCode') || ''
  const lsTalukaName = localStorage.getItem('talukaName') || ''

  // Values shown when a dropdown is locked (user's own jurisdiction)
  const defaultDistrict = first.districtCode || lsDistrictCode
  const defaultTaluka = first.talukaCode || lsTalukaCode
  const defaultCircle = first.circleCode || ''
  // TODO: no backend field for the user's own division/sub-division yet — locked
  // dropdowns show blank until villageData/profile carries divisionCode/subDivisionCode.
  const defaultDivision = ''
  const defaultSubDivision = ''

  /* ---------------- Selected values ---------------- */
  const [selDivision, setSelDivision] = useState('')
  const [selDistrict, setSelDistrict] = useState('')
  const [selSubDivision, setSelSubDivision] = useState('')
  const [selTaluka, setSelTaluka] = useState('')
  const [selCircle, setSelCircle] = useState('')
  const [selSajja, setSelSajja] = useState('')
  const [selVillage, setSelVillage] = useState('')
  const [selYear, setSelYear] = useState(initialRevenueYear)

  const divisionValue = divisionEnabled ? selDivision : String(defaultDivision || '')
  const districtValue = districtEnabled ? selDistrict : String(defaultDistrict || '')
  const subDivisionValue = subDivisionEnabled ? selSubDivision : String(defaultSubDivision || '')
  const talukaValue = talukaEnabled ? selTaluka : String(defaultTaluka || '')
  const circleValue = circleEnabled ? selCircle : String(defaultCircle || '')

  /* ---------------- Cascading filters (only enabled levels filter) ---------------- */
  const byDistrict = useMemo(
    () => villageData.filter((v) => matches(v, 'districtCode', districtEnabled ? selDistrict : '')),
    [villageData, districtEnabled, selDistrict],
  )
  const byTaluka = useMemo(
    () => byDistrict.filter((v) => matches(v, 'talukaCode', talukaEnabled ? selTaluka : '')),
    [byDistrict, talukaEnabled, selTaluka],
  )
  const byCircle = useMemo(
    () => byTaluka.filter((v) => matches(v, 'circleCode', circleEnabled ? selCircle : '')),
    [byTaluka, circleEnabled, selCircle],
  )

  /* ---------------- Options ---------------- */
  // विभाग/उपविभाग have no backend-linked villageData fields yet, so they don't
  // cascade-filter anything below them for now — see TODO on DIVISION_OPTIONS/SUBDIVISION_OPTIONS.
  const divisionOptions = DIVISION_OPTIONS
  const subDivisionOptions = SUBDIVISION_OPTIONS

  // TODO: replace district / taluka lists with APIs when backend provides them
  const districtOptions = useMemo(() => {
    const opts = uniqueOptions(villageData, 'districtCode', (v) => v.districtName || v.districtCode)
    if (lsDistrictCode && !opts.some((o) => o.value === String(lsDistrictCode))) {
      opts.push({ value: String(lsDistrictCode), label: lsDistrictName || lsDistrictCode })
    }
    return opts
  }, [villageData, lsDistrictCode, lsDistrictName])

  const talukaOptions = useMemo(() => {
    const getLabel = (v) =>
      v.talukaName || (String(v.talukaCode) === String(lsTalukaCode) ? lsTalukaName : '') || v.talukaCode
    const opts = uniqueOptions(byDistrict, 'talukaCode', getLabel)
    if (lsTalukaCode && !opts.some((o) => o.value === String(lsTalukaCode))) {
      opts.push({ value: String(lsTalukaCode), label: lsTalukaName || lsTalukaCode })
    }
    return opts
  }, [byDistrict, lsTalukaCode, lsTalukaName])

  const circleOptions = useMemo(
    () => uniqueOptions(byTaluka, 'circleCode', (v) => v.circleName || v.circleCode),
    [byTaluka],
  )

  const sajjaOptions = useMemo(
    () => uniqueOptions(byCircle.filter((v) => v.sajjaName), 'sajjaCode', (v) => v.sajjaName),
    [byCircle],
  )

  const villageOptions = useMemo(
    () =>
      sortByLabel(
        byCircle
          .filter((v) => !selSajja || String(v.sajjaCode) === String(selSajja))
          .map((v) => ({ value: v.cCode, label: v.villageName })),
      ),
    [byCircle, selSajja],
  )

  /* ---------------- Preselect an enabled dropdown that has a single option ---------------- */
  useEffect(() => {
    if (districtEnabled && !selDistrict && districtOptions.length === 1) setSelDistrict(districtOptions[0].value)
  }, [districtEnabled, selDistrict, districtOptions])

  useEffect(() => {
    if (talukaEnabled && !selTaluka && talukaOptions.length === 1) setSelTaluka(talukaOptions[0].value)
  }, [talukaEnabled, selTaluka, talukaOptions])

  useEffect(() => {
    if (circleEnabled && !selCircle && circleOptions.length === 1) setSelCircle(circleOptions[0].value)
  }, [circleEnabled, selCircle, circleOptions])

  // Clear village if it no longer belongs to the filtered list
  useEffect(() => {
    if (selVillage && !villageOptions.some((v) => String(v.value) === String(selVillage))) {
      setSelVillage('')
    }
  }, [villageOptions, selVillage])

  /* ---------------- Notify parent ---------------- */
  useEffect(() => {
    const villageObj = villageData.find((v) => String(v.cCode) === String(selVillage))
    const sajjaObj = villageData.find((v) => String(v.sajjaCode) === String(selSajja))

    const districtCode = districtValue || lsDistrictCode
    const talukaCode = villageObj?.talukaCode || talukaValue || defaultTaluka
    const circleCode = villageObj?.circleCode || circleValue || defaultCircle

    onChange?.({
      village: selVillage,
      villageName: villageObj?.villageName || '',
      sajja: selSajja,
      sajjaName: sajjaObj?.sajjaName || villageObj?.sajjaName || '',
      revenueYear: selYear,
      division: divisionValue,
      divisionName: labelOf(divisionOptions, divisionValue),
      districtCode,
      districtName: labelOf(districtOptions, districtCode) || lsDistrictName,
      subDivision: subDivisionValue,
      subDivisionName: labelOf(subDivisionOptions, subDivisionValue),
      talukaCode,
      talukaName: labelOf(talukaOptions, talukaCode) || lsTalukaName,
      circleCode,
      circleName:
        villageObj?.circleName || labelOf(circleOptions, circleCode) || first.circleName || '',
      roleLevel: level,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selDivision,
    selDistrict,
    selSubDivision,
    selTaluka,
    selCircle,
    selSajja,
    selVillage,
    selYear,
    villageData,
    level,
  ])

  /* ---------------- Handlers (cascade reset) ---------------- */
  const handleDivisionChange = (e) => {
    setSelDivision(e.target.value)
    setSelDistrict('')
    setSelSubDivision('')
    setSelTaluka('')
    setSelCircle('')
    setSelSajja('')
    setSelVillage('')
  }
  const handleDistrictChange = (e) => {
    setSelDistrict(e.target.value)
    setSelSubDivision('')
    setSelTaluka('')
    setSelCircle('')
    setSelSajja('')
    setSelVillage('')
  }
  const handleSubDivisionChange = (e) => {
    setSelSubDivision(e.target.value)
    setSelTaluka('')
    setSelCircle('')
    setSelSajja('')
    setSelVillage('')
  }
  const handleTalukaChange = (e) => {
    setSelTaluka(e.target.value)
    setSelCircle('')
    setSelSajja('')
    setSelVillage('')
  }
  const handleCircleChange = (e) => {
    setSelCircle(e.target.value)
    setSelSajja('')
    setSelVillage('')
  }
  const handleSajjaChange = (e) => {
    setSelSajja(e.target.value)
    setSelVillage('')
  }
  const handleVillageChange = (e) => setSelVillage(e.target.value)
  const handleYearChange = (e) => setSelYear(e.target.value)

  /* ---------------- Render ---------------- */
  return (
    <div className="co-filter-bar">
      <div className="co-filters-group">
        <FilterSelect
          label="विभाग"
          name="division"
          value={divisionValue}
          options={divisionOptions}
          onChange={handleDivisionChange}
          disabled={!divisionEnabled}
        />
        <FilterSelect
          label="जिल्हा"
          name="district"
          value={districtValue}
          options={districtOptions}
          onChange={handleDistrictChange}
          disabled={!districtEnabled}
        />
        <FilterSelect
          label="उपविभाग"
          name="subDivision"
          value={subDivisionValue}
          options={subDivisionOptions}
          onChange={handleSubDivisionChange}
          disabled={!subDivisionEnabled}
        />
        <FilterSelect
          label="तालुका"
          name="taluka"
          value={talukaValue}
          options={talukaOptions}
          onChange={handleTalukaChange}
          disabled={!talukaEnabled}
        />
        <FilterSelect
          label="मंडळ"
          name="circle"
          value={circleValue}
          options={circleOptions}
          onChange={handleCircleChange}
          disabled={!circleEnabled}
        />
        <FilterSelect
          label="सजा"
          name="sajja"
          value={selSajja}
          options={sajjaOptions}
          onChange={handleSajjaChange}
        />
        <FilterSelect
          label="गाव"
          name="village"
          value={selVillage}
          options={villageOptions}
          onChange={handleVillageChange}
        />
        {showRevenueYear && (
          <FilterSelect
            label="महसूल वर्ष"
            name="revenueYear"
            value={selYear}
            options={revenueYearOptions}
            onChange={handleYearChange}
          />
        )}
        {children && <div className="co-filter-actions">{children}</div>}
      </div>
    </div>
  )
}

export default RoleWiseLocationFilter
