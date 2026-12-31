/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useMemo } from 'react'
import { getRoleLevel, ROLE_LEVEL } from 'src/utils/roles'
import URLS from 'src/URLS'
import './VillageSelector.css'
import './RoleWiseLocationFilter.css'
import api from 'src/api/api'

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

const readLoginData = () => {
  const keys = ['userData', 'loginData', 'user', 'authData']
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed
    } catch {
      /* ignore */
    }
  }
  return {}
}

const readTalukaLst = () => {
  try {
    const raw = localStorage.getItem('talukaLst')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.error('Error parsing talukaLst from localStorage:', err)
    return []
  }
}

const ENCRY_KEYS = ['echDbName', 'echSchemaName', 'mhrDbName', 'mhrSchemaName', 'echHost', 'mhrHost']

const readEncryHeaders = () => {
  const out = {}
  ENCRY_KEYS.forEach((k) => {
    const v = localStorage.getItem(k)
    if (v) out[k] = v
  })
  return out
}

const persistEncry = (json) => {
  if (!json) return false
  let changed = false

  const setIfChanged = (k, v) => {
    if (v !== undefined && v !== null && localStorage.getItem(k) !== String(v)) {
      localStorage.setItem(k, v)
      changed = true
    }
  }

  const trySave = (obj) => {
    if (!obj || typeof obj !== 'object') return
    if (obj.encryHeaders && typeof obj.encryHeaders === 'object') {
      Object.entries(obj.encryHeaders).forEach(([k, v]) => setIfChanged(k, v))
    }
    ENCRY_KEYS.forEach((k) => {
      if (obj[k]) setIfChanged(k, obj[k])
    })
  }

  trySave(json)
  trySave(json.data)
  trySave(json.result)
  trySave(json.response)

  if (changed) {
    console.log('✅ encryHeaders updated:', readEncryHeaders())
  }
  return changed
}

const extractJson = async (res) => {
  if (res && typeof res.json === 'function') return await res.json()
  if (res && res.data !== undefined) return res.data
  return res
}

const assertOk = (res) => {
  if (res && typeof res.ok === 'boolean' && !res.ok) {
    throw new Error(`API failed: ${res.status}`)
  }
  if (res && typeof res.status === 'number' && res.status >= 400) {
    throw new Error(`API failed: ${res.status}`)
  }
}

const trimStr = (v) => (v === undefined || v === null ? '' : String(v).trim())

const matches = (v, field, value) =>
  !value ||
  v[field] === undefined ||
  v[field] === null ||
  trimStr(v[field]) === trimStr(value)

const sortByLabel = (list) =>
  list.sort((a, b) => String(a.label).localeCompare(String(b.label), 'mr'))

const uniqueOptions = (rows, codeKey, getLabel) => {
  const map = new Map()
  rows.forEach((v) => {
    const code = trimStr(v[codeKey])
    if (code !== '' && !map.has(code)) {
      map.set(code, getLabel(v))
    }
  })
  return sortByLabel(Array.from(map.entries()).map(([value, label]) => ({ value, label })))
}

const labelOf = (options, value) =>
  options.find((o) => String(o.value) === String(value))?.label || ''

// Generic array extraction from various payload shapes
const pickArray = (payload, extraKeys = []) => {
  if (Array.isArray(payload)) return payload
  if (!payload || typeof payload !== 'object') return []
  const candidates = [
    payload.data,
    payload.list,
    payload.result,
    payload.response,
    payload.districts,
    payload.districtList,
    payload.subDivisions,
    payload.subDivisionList,
    payload.subdivisions,
    payload.talukas,
    payload.talukaList,
    payload.mandals,
    payload.sajjas,
    payload.sajjaList,
    payload.data?.districts,
    payload.data?.districtList,
    payload.data?.subDivisions,
    payload.data?.subDivisionList,
    payload.data?.subdivisions,
    payload.data?.talukas,
    payload.data?.talukaList,
    payload.data?.list,
    payload.data?.mandals,
    payload.data?.sajjas,
    payload.data?.sajjaList,
    ...extraKeys.map((k) => payload[k]),
    ...extraKeys.map((k) => payload.data?.[k]),
  ]
  for (const c of candidates) {
    if (Array.isArray(c)) return c
  }
  return []
}

// Generic option list builder for districts / subDivisions / talukas
const buildCodeNameOptions = (rows, codeKeys, nameKeys) => {
  const map = new Map()
  rows.forEach((r) => {
    let code = ''
    for (const k of codeKeys) {
      if (r?.[k] !== undefined && r?.[k] !== null && trimStr(r[k]) !== '') {
        code = trimStr(r[k])
        break
      }
    }
    let name = ''
    for (const k of nameKeys) {
      if (r?.[k] !== undefined && r?.[k] !== null && trimStr(r[k]) !== '') {
        name = trimStr(r[k])
        break
      }
    }
    if (code !== '' && !map.has(code)) {
      map.set(code, name || code)
    }
  })
  return sortByLabel(Array.from(map.entries()).map(([value, label]) => ({ value, label })))
}

const normalizeDistricts = (payload) =>
  buildCodeNameOptions(
    pickArray(payload, ['districts', 'districtList']),
    ['districtCode', 'district_code', 'code', 'id'],
    ['districtName', 'district_name', 'name'],
  )

// FIX: API returns subdivCode / subdivName (with trailing spaces) — support these keys
const normalizeSubDivisions = (payload) =>
  buildCodeNameOptions(
    pickArray(payload, ['subDivisions', 'subDivisionList', 'subdivisions']),
    ['subdivCode', 'subDivisionCode', 'subdivisionCode', 'sub_div_code', 'code', 'id'],
    ['subdivName', 'subDivisionName', 'subdivisionName', 'sub_div_name', 'name'],
  )

const normalizeTalukas = (payload) =>
  buildCodeNameOptions(
    pickArray(payload, ['talukas', 'talukaList', 'talukaLst']),
    ['talukaCode', 'taluka_code', 'taluka_code', 'code', 'id'],
    ['talukaName', 'talukaname', 'taluka_name', 'name'],
  )
  
const normalizeMandals = (payload) => {
  const arr = pickArray(payload, ['mandals', 'mandalList', 'circleList', 'circles'])
  const map = new Map()
  arr.forEach((m) => {
    const code = trimStr(
      m.mandalCode ?? m.circleCode ?? m.code ?? m.mandal_code ?? m.circle_code ?? m.id,
    )
    const name = trimStr(
      m.mandalName ?? m.circleName ?? m.name ?? m.mandal_name ?? m.circle_name ?? '',
    )
    if (code !== '' && !map.has(code)) {
      map.set(code, name || code)
    }
  })
  return sortByLabel(Array.from(map.entries()).map(([value, label]) => ({ value, label })))
}

// Returns { sajjas: [{value,label}], villages: [{value,label,sajjaCode}] }
const normalizeSajjaRows = (payload, selectedCircleCode = '') => {
  const arr = pickArray(payload, ['sajjas', 'sajjaList'])
  const sajjaMap = new Map()
  const villageMap = new Map()

  arr.forEach((s) => {
    const sCode = trimStr(s.sajjaCode ?? s.sajja_code ?? s.code ?? s.sajjaId ?? s.id)
    const sName = trimStr(s.sajjaName ?? s.sajja_name ?? s.name ?? s.sajja ?? '')
    if (sCode !== '' && !sajjaMap.has(sCode)) {
      sajjaMap.set(sCode, sName || sCode)
    }

    const vCode = trimStr( s.cCode ?? s.ccode)
    const vName = trimStr(s.villageName ?? s.village_name ?? s.name ?? '')
    if (vCode !== '' && !villageMap.has(vCode)) {
      villageMap.set(vCode, {
        ...s,
        value: vCode,
        label: vName || vCode,
        sajjaCode: sCode,
        sajjaName: sName || sCode,
        circleCode: trimStr(
          s.circleCode ??
            s.circle_code ??
            s.mandalCode ??
            s.mandal_code ??
            selectedCircleCode,
        ),
      })
    }
  })

  const sajjas = sortByLabel(
    Array.from(sajjaMap.entries()).map(([value, label]) => ({ value, label })),
  )
  const villages = Array.from(villageMap.values()).sort((a, b) =>
    String(a.label).localeCompare(String(b.label), 'mr'),
  )
  return { sajjas, villages }
}

const normalizeDropDownExtras = (payload) => {
  const data = payload?.data ?? payload ?? {}
  const pickArr = (...candidates) => {
    for (const c of candidates) {
      if (Array.isArray(c)) return c
    }
    return []
  }
  const mandalRaw = pickArr(data.mandalList, data.mandals, data.circleList, data.circles)
  const sajjaRaw = pickArr(data.sajjaList, data.sajjas, data.sajjaLst)

  const toOpts = (rows, codeKeys, nameKeys) => {
    const map = new Map()
    rows.forEach((r) => {
      let code = ''
      for (const k of codeKeys) {
        if (r?.[k] !== undefined && r?.[k] !== null && trimStr(r[k]) !== '') {
          code = trimStr(r[k])
          break
        }
      }
      let name = ''
      for (const k of nameKeys) {
        if (r?.[k] !== undefined && r?.[k] !== null && trimStr(r[k]) !== '') {
          name = trimStr(r[k])
          break
        }
      }
      if (code !== '' && !map.has(code)) {
        map.set(code, name || code)
      }
    })
    return sortByLabel(Array.from(map.entries()).map(([value, label]) => ({ value, label })))
  }

  return {
    mandals: toOpts(
      mandalRaw,
      ['mandalCode', 'circleCode', 'code', 'mandal_code', 'circle_code', 'cCode'],
      ['mandalName', 'circleName', 'name', 'mandal_name', 'circle_name'],
    ),
    sajjas: toOpts(
      sajjaRaw,
      ['sajjaCode', 'code', 'sajja_code'],
      ['sajjaName', 'name', 'sajja_name'],
    ),
  }
}

const DEFAULT_REVENUE_YEARS = [
  { value: '2026-27', label: '2026-27' },
  { value: '2025-26', label: '2025-26' },
]

const DIVISION_OPTIONS = [
  { value: '1', label: 'पुणे' },
  { value: '2', label: 'नागपूर' },
  { value: '3', label: 'नाशिक' },
  { value: '4', label: 'छत्रपती संभाजीनगर' },
  { value: '5', label: 'कोकण(मुंबई)' },
  { value: '6', label: 'अमरावती' },
]

const SUBDIVISION_OPTIONS = []

/* ------------------------------------------------------------------ */
/*  Role-wise Location Filter                                          */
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

  /* ---------------- Source data ---------------- */
  const loginData = useMemo(readLoginData, [])
  const villageData = useMemo(readVillageData, [])
  const first = villageData[0] || {}

  const desg = loginData.desg || localStorage.getItem('desg') || ''
  const isDDE = desg === 'DDE'
  const isDDC = desg === 'DDC'
  const isSC = desg === 'SC'

  const talukaLst = useMemo(() => {
    const ls = readTalukaLst()
    if (ls.length) return ls
    return Array.isArray(loginData.talukaLst) ? loginData.talukaLst : []
  }, [loginData])

  const lsDistrictCode = localStorage.getItem('districtCode') || loginData.districtCode || ''
  const lsDistrictName = localStorage.getItem('districtName') || loginData.districtName || ''
  const lsTalukaCode = localStorage.getItem('talukaCode') || ''
  const lsTalukaName = localStorage.getItem('talukaName') || ''
  const lsDivisionCode = localStorage.getItem('divisionCode') || loginData.divisionCode || ''

  // DDC: division fixed (single division from login), district -> subDivision -> taluka
  // DDE: district fixed (own district), taluka selectable from talukaLst.
  const divisionEnabled = level >= ROLE_LEVEL.SC
  const districtEnabled = isDDC ? true : isDDE ? false : level >= ROLE_LEVEL.DDC
  const subDivisionEnabled = level === ROLE_LEVEL.SDO || isDDC || isSC
  const talukaEnabled = isDDC ? true : isDDE ? true : level >= ROLE_LEVEL.TAHSIL
  const circleEnabled = true

  const defaultDistrict = first.districtCode || lsDistrictCode
  const defaultTaluka = first.talukaCode || lsTalukaCode
  const defaultCircle = first.circleCode || ''
  const assignedDivision = Array.isArray(loginData.divisionLst) ? loginData.divisionLst[0] : null
  const assignedDivisionCode = trimStr(assignedDivision?.divisionCode)
  const challanDivisionCode =
    Array.isArray(loginData.challanHeads) && loginData.challanHeads[0]?.divisionCode
      ? String(loginData.challanHeads[0].divisionCode)
      : ''
  const defaultDivision =
    assignedDivisionCode || first.divisionCode || lsDivisionCode || challanDivisionCode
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

  /* ---------------- API state ---------------- */
  const [mandals, setMandals] = useState([])
  const [loadingMandals, setLoadingMandals] = useState(false)

  const [sajjas, setSajjas] = useState([])
  const [apiVillages, setApiVillages] = useState([])
  const [loadingSajjas, setLoadingSajjas] = useState(false)

  // DDC flow lists
  const [ddcDistricts, setDdcDistricts] = useState([])
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [ddcSubDivisions, setDdcSubDivisions] = useState([])
  const [loadingSubDivisions, setLoadingSubDivisions] = useState(false)
  const [ddcTalukas, setDdcTalukas] = useState([])
  const [loadingTalukas, setLoadingTalukas] = useState(false)

  const [extraDropdowns, setExtraDropdowns] = useState({ mandals: [], sajjas: [] })
  const [loadingDropDowns, setLoadingDropDowns] = useState(false)

  const [encryVersion, setEncryVersion] = useState(0)
  const [headersLoaded, setHeadersLoaded] = useState(() => Object.keys(readEncryHeaders()).length > 0)

  const divisionValue = divisionEnabled ? selDivision : String(defaultDivision || '')
  const districtValue = districtEnabled ? selDistrict : String(defaultDistrict || '')
  const subDivisionValue = subDivisionEnabled ? selSubDivision : String(defaultSubDivision || '')
  const talukaValue = talukaEnabled ? selTaluka : String(defaultTaluka || '')
  const circleValue = circleEnabled ? selCircle : String(defaultCircle || '')

  const getAuthToken = () =>
    localStorage.getItem('accessToken') || loginData.accessToken || ''

  const buildHeaders = () => {
    const token = getAuthToken()
    const hdrs = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...readEncryHeaders(),
    }
    console.log('📤 Request headers:', hdrs)
    return hdrs
  }

  /* ---------------- DDC/SC: 1) Fetch districts ---------------- */
  useEffect(() => {
    if (!isDDC && !isSC) return
    const divCode = trimStr(divisionValue || defaultDivision)
    if (!divCode) {
      setDdcDistricts([])
      return
    }

    let cancelled = false
    const controller = new AbortController()

    const fetchDistricts = async () => {
      setLoadingDistricts(true)
      try {
        const url = `${URLS.AuthURL}/getDropDownsDistrict?divisionCode=${encodeURIComponent(divCode)}`
        const res = await api.get(url, { headers: buildHeaders(), signal: controller.signal })
        assertOk(res)
        const json = await extractJson(res)
        if (persistEncry(json)) setEncryVersion((v) => v + 1)
        if (!cancelled) setDdcDistricts(normalizeDistricts(json))
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          console.error('Error fetching DDC districts:', err)
          if (!cancelled) setDdcDistricts([])
        }
      } finally {
        if (!cancelled) setLoadingDistricts(false)
      }
    }

    fetchDistricts()
    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDDC, isSC, divisionValue, defaultDivision, loginData])

  /* ---------------- DDC/SC: 2) get sub-divisions by district ---------------- */
  useEffect(() => {
    if (!isDDC && !isSC) return
    const distCode = trimStr(districtValue || (isSC ? '' : defaultDistrict))
    if (!distCode) {
      setDdcSubDivisions([])
      return
    }

    let cancelled = false
    const controller = new AbortController()

    const fetchSubDivisions = async () => {
      setLoadingSubDivisions(true)
      try {
        const url = `${URLS.AuthURL}/getSubDivisionsByDistrictCode/${encodeURIComponent(distCode)}`
        const res = await api.get(url, { headers: buildHeaders(), signal: controller.signal })
        assertOk(res)
        const json = await extractJson(res)
        if (persistEncry(json)) setEncryVersion((v) => v + 1)
        if (!cancelled) setDdcSubDivisions(normalizeSubDivisions(json))
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          console.error('Error fetching DDC sub-divisions:', err)
          if (!cancelled) setDdcSubDivisions([])
        }
      } finally {
        if (!cancelled) setLoadingSubDivisions(false)
      }
    }

    fetchSubDivisions()
    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDDC, isSC, districtValue, defaultDistrict, loginData])

  /* ---------------- DDC/SC: 3) get talukas by sub-division ---------------- */
  useEffect(() => {
    if (!isDDC && !isSC) return
    const subDivCode = trimStr(subDivisionValue)
    if (!subDivCode) {
      setDdcTalukas([])
      return
    }

    let cancelled = false
    const controller = new AbortController()

    const fetchTalukas = async () => {
      setLoadingTalukas(true)
      try {
        const url = `${URLS.AuthURL}/getTalukasBySubDivisionCode/${encodeURIComponent(subDivCode)}`
        const res = await api.get(url, { headers: buildHeaders(), signal: controller.signal })
        assertOk(res)
        const json = await extractJson(res)
        if (persistEncry(json)) setEncryVersion((v) => v + 1)
        if (!cancelled) setDdcTalukas(normalizeTalukas(json))
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          console.error('Error fetching DDC talukas:', err)
          if (!cancelled) setDdcTalukas([])
        }
      } finally {
        if (!cancelled) setLoadingTalukas(false)
      }
    }

    fetchTalukas()
    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDDC, isSC, subDivisionValue, loginData])

  /* ---------------- 4) Fetch getDropDownsVillage for encryHeaders ---------------- */
  useEffect(() => {
    const distCode = districtValue || lsDistrictCode
    const talukaCodeValue = talukaValue

    if (!distCode || !talukaCodeValue) {
      setExtraDropdowns({ mandals: [], sajjas: [] })
      return
    }

    let cancelled = false
    const controller = new AbortController()

    const fetchVillageDropdowns = async () => {
      setLoadingDropDowns(true)
      try {
        const url = `${URLS.BaseURL}/landRevenue/getDropDownsVillage?districtCode=${encodeURIComponent(
          trimStr(distCode),
        )}&talukaCode=${encodeURIComponent(trimStr(talukaCodeValue))}`
        const res = await api.get(url, {
          headers: buildHeaders(),
          signal: controller.signal,
        })
        assertOk(res)
        const json = await extractJson(res)

        if (persistEncry(json)) {
          setEncryVersion((v) => v + 1)
        }

        if (!cancelled) setExtraDropdowns(normalizeDropDownExtras(json))
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          console.error('Error fetching getDropDownsVillage:', err)
          if (!cancelled) setExtraDropdowns({ mandals: [], sajjas: [] })
        }
      } finally {
        if (!cancelled) {
          setLoadingDropDowns(false)
          setHeadersLoaded(true)
        }
      }
    }

    fetchVillageDropdowns()
    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtValue, talukaValue, lsDistrictCode, loginData])

  /* ---------------- 5) Fetch mandals when taluka + headers ready ---------------- */
  useEffect(() => {
    const code = trimStr(talukaValue)
    if (!code) {
      setMandals([])
      return
    }
    if (!headersLoaded) return

    let cancelled = false
    const controller = new AbortController()

    const fetchMandals = async () => {
      setLoadingMandals(true)
      try {
        const url = `${URLS.AuthURL}/getMandalsByTalukaCode/${encodeURIComponent(code)}`
        const res = await api.get(url, {
          headers: buildHeaders(),
          signal: controller.signal,
        })
        assertOk(res)
        const json = await extractJson(res)

        if (persistEncry(json)) {
          setEncryVersion((v) => v + 1)
        }

        if (!cancelled) setMandals(normalizeMandals(json))
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          console.error('Error fetching mandals:', err)
          if (!cancelled) setMandals([])
        }
      } finally {
        if (!cancelled) setLoadingMandals(false)
      }
    }

    fetchMandals()
    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talukaValue, loginData, encryVersion, headersLoaded])

  /* ---------------- 6) Fetch sajjas + villages when circle selected ---------------- */
  useEffect(() => {
    const code = trimStr(circleValue)
    if (!code) {
      setSajjas([])
      setApiVillages([])
      return
    }
    if (!headersLoaded) return

    let cancelled = false
    const controller = new AbortController()

    const fetchSajjas = async () => {
      setLoadingSajjas(true)
      try {
        const url = `${URLS.AuthURL}/getSajjasByCircleCode/${encodeURIComponent(code)}`
        const res = await api.get(url, {
          headers: buildHeaders(),
          signal: controller.signal,
        })
        assertOk(res)
        const json = await extractJson(res)
        localStorage.setItem('sajjaList', JSON.stringify(json))
console.log(json,"sazaListttttttt")
        if (persistEncry(json)) {
          setEncryVersion((v) => v + 1)
        }

        if (!cancelled) {
          const { sajjas: sOpts, villages: vOpts } = normalizeSajjaRows(json, code)
          setSajjas(sOpts)
          setApiVillages(vOpts)

        }
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          console.error('Error fetching sajjas:', err)
          if (!cancelled) {
            setSajjas([])
            setApiVillages([])
          }
        }
      } finally {
        if (!cancelled) setLoadingSajjas(false)
      }
    }

    fetchSajjas()
    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circleValue, loginData, encryVersion, headersLoaded])

  /* ---------------- Cascading filters (villageData) ---------------- */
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
  const divisionOptions = useMemo(() => {
    const opts = [...DIVISION_OPTIONS]
    if (assignedDivisionCode && !opts.some((o) => String(o.value) === assignedDivisionCode)) {
      opts.push({
        value: assignedDivisionCode,
        label: assignedDivision?.divisionName || assignedDivisionCode,
      })
    }
    if (lsDivisionCode && !opts.some((o) => String(o.value) === String(lsDivisionCode))) {
      opts.push({
        value: String(lsDivisionCode),
        label: localStorage.getItem('divisionName') || String(lsDivisionCode),
      })
    }
    return opts
  }, [assignedDivisionCode, assignedDivision, lsDivisionCode])

  const subDivisionOptions = useMemo(() => {
    if ((isDDC || isSC) && ddcSubDivisions.length) return ddcSubDivisions
    return SUBDIVISION_OPTIONS
  }, [isDDC, isSC, ddcSubDivisions])

  const districtOptions = useMemo(() => {
    if ((isDDC || isSC) && ddcDistricts.length) return ddcDistricts

    const opts = uniqueOptions(villageData, 'districtCode', (v) => v.districtName || v.districtCode)
    if (lsDistrictCode && !opts.some((o) => String(o.value) === String(lsDistrictCode))) {
      opts.push({ value: String(lsDistrictCode), label: lsDistrictName || String(lsDistrictCode) })
    }
    return opts
  }, [isDDC, isSC, ddcDistricts, villageData, lsDistrictCode, lsDistrictName])

  const talukaOptions = useMemo(() => {
    if (isDDC || isSC) return ddcTalukas

    if (isDDE && talukaLst.length) {
      const map = new Map()
      talukaLst.forEach((t) => {
        const code = trimStr(t.talukaCode)
        const name = trimStr(t.talukaName)
        if (code !== '' && !map.has(code)) {
          map.set(code, name || code)
        }
      })
      return sortByLabel(Array.from(map.entries()).map(([value, label]) => ({ value, label })))
    }

    const getLabel = (v) =>
      v.talukaName || (trimStr(v.talukaCode) === trimStr(lsTalukaCode) ? lsTalukaName : '') || v.talukaCode
    const opts = uniqueOptions(byDistrict, 'talukaCode', getLabel)
    if (lsTalukaCode && !opts.some((o) => String(o.value) === String(lsTalukaCode))) {
      opts.push({ value: String(lsTalukaCode), label: lsTalukaName || String(lsTalukaCode) })
    }
    return opts
  }, [isDDC, isSC, ddcTalukas, isDDE, talukaLst, byDistrict, lsTalukaCode, lsTalukaName])

  const circleOptions = useMemo(() => {
    if (mandals.length) return mandals
    if (extraDropdowns.mandals.length) return extraDropdowns.mandals
    return uniqueOptions(byTaluka, 'circleCode', (v) => v.circleName || v.circleCode)
  }, [mandals, extraDropdowns.mandals, byTaluka])

  // Sajja options: API → extras → villageData
  const sajjaOptions = useMemo(() => {
    if (sajjas.length) return sajjas
    if (extraDropdowns.sajjas.length) return extraDropdowns.sajjas
    return uniqueOptions(byCircle.filter((v) => v.sajjaName), 'sajjaCode', (v) => v.sajjaName)
  }, [sajjas, extraDropdowns.sajjas, byCircle])

  // Village options: API villages (filtered by selected sajja) → villageData fallback
  const villageOptions = useMemo(() => {
    if (apiVillages.length) {
      const filtered = selSajja
        ? apiVillages.filter((v) => trimStr(v.sajjaCode) === trimStr(selSajja))
        : apiVillages
      return filtered.map((v) => ({ ...v, value: v.value, label: v.label }))
    }
    return sortByLabel(
      byCircle
        .filter((v) => !selSajja || trimStr(v.sajjaCode) === trimStr(selSajja))
        .map((v) => ({
          ...v,
          value: v.cCode,
          label: v.villageName,
          circleCode: v.circleCode || circleValue,
        })),
    )
  }, [apiVillages, byCircle, selSajja, circleValue])

  /* ---------------- Preselect single-option dropdowns ---------------- */
  useEffect(() => {
    if (districtEnabled && !selDistrict && districtOptions.length === 1) setSelDistrict(districtOptions[0].value)
  }, [districtEnabled, selDistrict, districtOptions])

  useEffect(() => {
    if (talukaEnabled && !selTaluka && talukaOptions.length === 1) setSelTaluka(talukaOptions[0].value)
  }, [talukaEnabled, selTaluka, talukaOptions])

  useEffect(() => {
    if (circleEnabled && !selCircle && circleOptions.length === 1) setSelCircle(circleOptions[0].value)
  }, [circleEnabled, selCircle, circleOptions])

  useEffect(() => {
    if (selCircle && !circleOptions.some((o) => String(o.value) === String(selCircle))) {
      setSelCircle('')
    }
  }, [circleOptions, selCircle])

  useEffect(() => {
    if (selSajja && !sajjaOptions.some((o) => String(o.value) === String(selSajja))) {
      setSelSajja('')
    }
  }, [sajjaOptions, selSajja])

  useEffect(() => {
    if (selVillage && !villageOptions.some((v) => String(v.value) === String(selVillage))) {
      setSelVillage('')
    }
  }, [villageOptions, selVillage])

  /* ---------------- Notify parent ---------------- */
  useEffect(() => {
    const villageObj = villageData.find((v) => String(v.cCode) === String(selVillage))
    const sajjaObj = villageData.find((v) => String(v.sajjaCode) === String(selSajja))
    const mandalObj = circleOptions.find((o) => String(o.value) === String(circleValue))

    const districtCode = districtValue || lsDistrictCode
    const talukaCode = villageObj?.talukaCode || talukaValue || defaultTaluka
    const circleCode = villageObj?.circleCode || circleValue || defaultCircle
console.log(villageOptions,"sajjaObjsajjaObj")
    onChange?.({
      village: selVillage,
      villageName: villageObj?.villageName || labelOf(villageOptions, selVillage),
      villageCodes: villageOptions
        .filter((v) => !selVillage || String(v.value) === String(selVillage))
        .map((v) => ({
          ccode: trimStr(v.value),
          circleCode: trimStr(v.circleCode || circleCode),
          circleName: trimStr(
            labelOf(circleOptions, trimStr(v.circleCode || (selCircle ? circleCode : ''))) ||
              v.circleName,
          ),
          sajjaCode: trimStr(v.sajjaCode || selSajja),
          sajjaName: trimStr(v.sajjaName),
          villageName: trimStr(v.villageName || v.label),
        }))
        .filter((v) => v.ccode),
      sajja: selSajja,
      sajjaName: sajjaObj?.sajjaName || labelOf(sajjaOptions, selSajja),
      selectedCircleCode: trimStr(selCircle),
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
        villageObj?.circleName ||
        mandalObj?.label ||
        labelOf(circleOptions, circleCode) ||
        first.circleName ||
        '',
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
    divisionValue,
    districtValue,
    talukaValue,
    divisionOptions,
    districtOptions,
    subDivisionOptions,
    talukaOptions,
    circleOptions,
    sajjaOptions,
    villageOptions,
  ])

  /* ---------------- Handlers ---------------- */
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
          disabled={!districtEnabled || ((isDDC || isSC) && loadingDistricts)}
        />
        {subDivisionEnabled && (
          <FilterSelect
            label="उपविभाग"
            name="subDivision"
            value={subDivisionValue}
            options={subDivisionOptions}
            onChange={handleSubDivisionChange}
            disabled={(isDDC || isSC) && loadingSubDivisions}
          />
        )}
        <FilterSelect
          label="तालुका"
          name="taluka"
          value={talukaValue}
          options={talukaOptions}
          onChange={handleTalukaChange}
          disabled={!talukaEnabled || ((isDDC || isSC) && loadingTalukas)}
        />
        <FilterSelect
          label="मंडळ"
          name="circle"
          value={circleValue}
          options={circleOptions}
          onChange={handleCircleChange}
          disabled={!circleEnabled || loadingMandals || loadingDropDowns}
        />
        <FilterSelect
          label="सजा"
          name="sajja"
          value={selSajja}
          options={sajjaOptions}
          onChange={handleSajjaChange}
          disabled={loadingSajjas}
        />
        <FilterSelect
          label="गाव"
          name="village"
          value={selVillage}
          options={villageOptions}
          onChange={handleVillageChange}
          disabled={loadingSajjas}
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