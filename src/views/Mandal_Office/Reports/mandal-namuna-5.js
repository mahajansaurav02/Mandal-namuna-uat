/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Toast, successToast, errorToast, warningToast, infoToast } from 'src/views/ui/Toast'
import ExcelDownloadButton from 'src/views/ui/ExcelDownloadButton'
import RoleWiseLocationFilter from 'src/components/RoleWiseLocationFilter'
import { getRoleLevel, getLocationColumns, LOCATION_COLUMNS } from 'src/utils/roles'
import URLS from 'src/URLS'
import api from 'src/api/api'
import './ModernReport.css'

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const isEmpty = (v) => v === null || v === undefined || String(v).trim() === ''
const show = (v) => (isEmpty(v) ? '-' : v)

// Same H.आर.चौमी display as eChawadi Form 3: insert '.' before the last 2 digits
const formatArea = (v) => {
  if (isEmpty(v)) return '-'
  const s = String(v).trim()
  if (s.length <= 2) return s
  return `${s.slice(0, -2)}.${s.slice(-2)}`
}

/* ------------------------------------------------------------------ */
/*  Form 3 (इनाम पत्रक) columns — same order as eChawadi VillageForm3Table */
/*  excelLabel must be unique (आकारणी (रु.पैसे) appears 3 times)        */
/* ------------------------------------------------------------------ */
const FORM_COLUMNS = [
  { key: 'classes', excelLabel: 'इनाम वर्ग' },
  { key: 'kindAndHowLongContinuable', excelLabel: 'प्रकार आणि किती काळ चालू रहावयाची' },
  { key: 'runningNoEachClass', excelLabel: 'प्रत्येक वर्गातील चालु क्रमांक' },
  // {
  //   key: 'noInRegisterOfLands',
  //   excelLabel:
  //     'दुमाला जमिनीच्या नोंदवहीतील (ॲलिनेशन रजिस्टर) क्रमांक,धारणाप्रकार आणि निर्णय असल्यास',
  // },
  { key: 'sanadNo', excelLabel: 'सनद क्र.' },
  { key: 'surveyNumber', excelLabel: 'भूमापन क्रमांक आणि हिस्सा क्रमांक' },
  { key: 'netCultiAreaH', excelLabel: 'लागवडक्षम क्षेत्र (हे.आर.चौमी)', area: true },
  { key: 'potKharabArea', excelLabel: 'पोटखराब क्षेत्र (हे.आर.चौमी)', area: true },
  { key: 'totalArea', excelLabel: 'एकूण क्षेत्र (हे.आर.चौमी)', area: true },
  { key: 'assessment', excelLabel: 'आकारणी (रु.पैसे)' },
  { key: 'naAreaH', excelLabel: 'अकृषिक वापराखालील क्षेत्र', area: true },
  { key: 'naAssessment', excelLabel: 'अकृषिक आकारणी (रु.पैसे)' },
  { key: 'juniSalami', excelLabel: 'जुडी/सलामी' },
  { key: 'rate', excelLabel: 'जमाबंदी - दर' },
  { key: 'echAssessment', excelLabel: 'जमाबंदी - आकारणी (रु.पैसे)' },
  { key: 'total', excelLabel: 'एकूण' },
  // { key: 'netPending', excelLabel: 'दुमालादाराकडील शिल्लक किंवा नुकसान' },
  { key: 'remarks', excelLabel: 'शेरा' },
]

const cellValue = (row, col) =>
  col.area
    ? row.areaValuesAreDecimal
      ? show(row[col.key])
      : formatArea(row[col.key])
    : show(row[col.key])

const SUM_FIELDS = [
  'netCultiAreaH',
  'potKharabArea',
  'totalArea',
  'assessment',
  'naAreaH',
  'naAssessment',
  'juniSalami',
  'echAssessment',
  'total',
  'netPending',
]

const getVillageCode = (row) =>
  String(row.ccode ?? row.cCode ?? row.villageCode ?? row.village_code ?? '').trim()

const isBlankSummaryValue = (value) =>
  isEmpty(value) || String(value).trim() === '-'

export const aggregateForm3RowsBySajja = (rows, villageMetadata) => {
  const groups = new Map()

  rows.forEach((row, index) => {
    const village = villageMetadata.get(getVillageCode(row))
    const sajjaCode = String(row.sajjaCode || row.sajja_code || village?.sajjaCode || '').trim()
    const sajjaName = String(
      row.sajjaName || row.sajja_name || village?.sajjaName || sajjaCode,
    ).trim()
    const groupKey = sajjaCode || sajjaName || getVillageCode(row) || `row-${index}`

    if (!groups.has(groupKey)) {
      groups.set(groupKey, { sajjaName, rows: [] })
    }
    groups.get(groupKey).rows.push(row)
  })

  return Array.from(groups.values()).map((group) => {
    const aggregated = { ...group.rows[0], sajjaName: group.sajjaName, villageName: '' }

    FORM_COLUMNS.forEach(({ key }) => {
      const values = group.rows.map((row) => row[key]).filter((value) => !isBlankSummaryValue(value))

      if (SUM_FIELDS.includes(key)) {
        const numbers = values.map((value) => Number(String(value).replace(/,/g, '').trim()))
        if (numbers.some((value) => !Number.isFinite(value))) {
          throw new Error(`Invalid numeric value in Form 3 summary field "${key}"`)
        }
        aggregated[key] = numbers.reduce((sum, value) => sum + value, 0)
      } else {
        const uniqueValues = [...new Set(values.map((value) => String(value)))]
        aggregated[key] = uniqueValues.length === 1 ? uniqueValues[0] : ''
      }
    })

    return aggregated
  })
}

export const mapForm3TalukaMandalRows = (responseData) => {
  if (!Array.isArray(responseData)) return []

  return responseData
    .flatMap((taluka) => (Array.isArray(taluka?.mandalList) ? taluka.mandalList : []))
    .map((mandal) => ({
      ...mandal,
      circleName: mandal.circleName || mandal.mandalName || mandal.circleCode || '',
      sajjaName: mandal.sajjaCount,
      villageName: mandal.villageCount,
      surveyNumber: mandal.pinCount,
      netCultiAreaH: mandal.totalCultivableArea,
      potKharabArea: mandal.totalPotkharabArea,
      totalArea: mandal.totalArea,
      areaValuesAreDecimal: true,
      juniSalami: mandal.totalJuniSalami,
      echAssessment: mandal.totalEchAssessment,
      total: mandal.total,
      netPending: mandal.totalNetPending,
    }))
}

const groupHeaderStyle = { textAlign: 'center', borderBottom: '1px solid var(--mr-border)' }
const subHeaderStyle = { fontSize: '0.75rem' }

const MandalNamuna5 = () => {
  /* ---------------- Selection from RoleWiseLocationFilter ---------------- */
  const [selection, setSelection] = useState({
    village: '',
    villageName: '',
    villageCodes: [],
    sajja: '',
    sajjaName: '',
    revenueYear: '2026-27',
    districtCode: '',
    districtName: '',
    talukaCode: '',
    talukaName: '',
    circleCode: '',
    circleName: '',
    selectedCircleCode: '',
  
  })

  /* ---------------- Report data ---------------- */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetched, setFetched] = useState(false)
  const latestLocation = useRef('')
  /* ---------------- Role-wise columns ---------------- */
  const roleLevel = useMemo(() => getRoleLevel(), [])
  const visibleLocCols = useMemo(() => getLocationColumns(roleLevel), [roleLevel])
  const totalColumns = 1 + visibleLocCols.length + FORM_COLUMNS.length

  // Clear old rows whenever the selected location changes.
  useEffect(() => {
    latestLocation.current = JSON.stringify([
      selection.districtCode,
      selection.talukaCode,
      selection.circleCode,
      selection.selectedCircleCode,
      selection.sajja,
      selection.village,
    ])
    setReportData([])
    setFetched(false)
  }, [
    selection.districtCode,
    selection.talukaCode,
    selection.circleCode,
    selection.selectedCircleCode,
    selection.sajja,
    selection.village,
  ])

  /* ---------------- Fetch on "डेटा मिळवा" ---------------- */
  const fetchReport = async () => {
    const districtCode = String(selection.districtCode || localStorage.getItem('districtCode') || '')
    const talukaCode = String(selection.talukaCode || localStorage.getItem('talukaCode') || '')
    const hasSelectedCircle =
      selection.selectedCircleCode !== undefined
        ? Boolean(selection.selectedCircleCode)
        : Boolean(selection.circleCode)
    const isTalukaSummary = !selection.village && !hasSelectedCircle
    if (!selection.village && !hasSelectedCircle && (!districtCode || !talukaCode)) {
      warningToast('कृपया तालुका किंवा मंडळ निवडा')
      return
    }

    const requestedLocation = JSON.stringify([
      selection.districtCode,
      selection.talukaCode,
      selection.circleCode,
      selection.selectedCircleCode,
      selection.sajja,
      selection.village,
    ])
    setLoading(true)
    try {
      let res
      let rows
      if (selection.village) {
        const query = new URLSearchParams({
          districtCode,
          talukaCode,
          cCode: String(selection.village),
        })
        const url = `${URLS.BaseURL}/form3/getForm3Report?${query.toString()}`
        res = await api.get(url)
        rows = res.data?.form3Data || []
      } else if (isTalukaSummary) {
        const url = `${URLS.BaseURL}/form3/getForm3TalukaSummaryReport`
        const response = await api.post(
          url,
          [{ talukaCode, districtCode }],
          { headers: { 'Content-Type': 'application/json' } },
        )
        rows = mapForm3TalukaMandalRows(response.data)
      } else {
        const ccodePayload = (selection.villageCodes || [])
          .map((village) => String(village.ccode || '').trim())
          .filter(Boolean)
          .map((ccode) => ({ ccode }))

        if (ccodePayload.length === 0) {
          warningToast('निवडलेल्या मंडळ किंवा सज्जासाठी गावे उपलब्ध नाहीत')
          return
        }
        const url = `${URLS.BaseURL}/form3/getForm3SummaryReport`
        res = await api.post(url, ccodePayload, {
          headers: { 'Content-Type': 'application/json' },
        })
        rows = Array.isArray(res.data) ? res.data : res.data?.form3Data || []
      }

      // Ignore results from a request for a location that has since changed.
      if (latestLocation.current !== requestedLocation) return

      // Every location column (विभाग … गाव) gets the value selected in the dropdowns
      const locationFields = Object.fromEntries(
        LOCATION_COLUMNS.map((c) => [c.key, selection[c.key] || '']),
      )
      const villageMetadata = new Map(
        (selection.villageCodes || []).map((village) => [String(village.ccode), village]),
      )
      let displayRows
      if (selection.village) {
        displayRows = rows.map((row) => ({ ...row, ...locationFields }))
      } else if (isTalukaSummary) {
        displayRows = rows.map((row) => ({
          ...row,
          ...locationFields,
          circleName:
            row.circleName ||
            row.mandalName ||
            row.circle_name ||
            row.mandal_name ||
            (typeof row.mandal === 'string' ? row.mandal : '') ||
            row.circleCode ||
            row.mandalCode ||
            '',
            sajjaName: row.sajjaName ?? '',
            villageName: row.villageName ?? '',
        }))
      } else if (selection.sajja) {
        displayRows = rows.map((row) => {
          const village = villageMetadata.get(getVillageCode(row))
          return {
            ...row,
            ...locationFields,
            sajjaName: village?.sajjaName || row.sajjaName || row.sajja_name || selection.sajjaName,
            villageName: village?.villageName || row.villageName || row.village_name || '',
          }
        })
      } else {
        displayRows = aggregateForm3RowsBySajja(rows, villageMetadata).map((row) => ({
          ...row,
          ...locationFields,
          sajjaName: row.sajjaName || selection.sajjaName,
          villageName: '',
        }))
      }
      setReportData(
        displayRows.map((r, i) => ({
          id: r.id ?? i + 1,
          srNo: i + 1,
          // Summary rows use their actual sazza/village; detail rows retain selection labels.
          ...r,
          // Form 3 fields
          surveyNumber: isTalukaSummary
            ? r.surveyNumber
            : !selection.village && !selection.sajja
              ? ''
              : r.hissaNo == null || String(r.hissaNo).trim() === ''
                ? r.pin
                : r.pin + '/' + r.hissaNo,
          hissaNo: r.hissaNo,
          classes: r.classes,
          kindAndHowLongContinuable: r.kindAndHowLongContinuable,
          runningNoEachClass: r.runningNoEachClass,
          noInRegisterOfLands: r.noInRegisterOfLands,
          sanadNo: r.sanadNo,
          netCultiAreaH: r.netCultiAreaH,
          assessment: r.assessment,
          areaUnderNaUse: r.areaUnderNaUse,
          remarks: r.remarks,
          potKharabArea: r.potKharabArea,
          totalArea: r.totalArea,
          naAreaH: r.naAreaH,
          naAssessment: r.naAssessment,
          juniSalami: r.juniSalami,
          rate: r.rate,
          echAssessment: r.echAssessment,
          netPending: r.netPending,
          total: r.total,
        })),
      )

      setFetched(true)
      if (rows.length > 0) successToast('Records Fetched!!')
      else infoToast('कोणत्याही नोंदी आढळल्या नाहीत')
    } catch (err) {
      console.error('getForm3Report error:', err)
      errorToast(err?.response?.data?.message || 'डेटा मिळवताना त्रुटी आली')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  /* ---------------- Excel: same columns/order as the table ---------------- */
  const excelData = useMemo(
    () =>
      reportData.map((row) => {
        const out = { 'अ.क्र': row.srNo }
        visibleLocCols.forEach((c) => {
          out[c.label] = show(row[c.key])
        })
        FORM_COLUMNS.forEach((c) => {
          out[c.excelLabel] = cellValue(row, c)
        })
        return out
      }),
    [reportData, visibleLocCols],
  )

  /* ---------------- Render ---------------- */
  return (
    <div className="mr-container">
      <Toast />

      {/* Page Header */}
      <div className="mr-page-header">
        <h1 className="mr-page-title">मंडळातील इनाम व वतन जमिनीची नोंदवही</h1>
      </div>

      {/* Reusable role-wise location filter */}
      <RoleWiseLocationFilter
        onChange={setSelection}
        roleLevel={roleLevel}
        initialRevenueYear="2026-27"
      >
        <button
          className="mr-btn-primary"
          onClick={fetchReport}
          disabled={
            loading ||
            (!selection.selectedCircleCode &&
              !(selection.districtCode && selection.talukaCode))
          }
        >
          {loading ? 'लोड होत आहे…' : 'डेटा मिळवा'}
        </button>
      </RoleWiseLocationFilter>

      {/* Info Banner */}
      <div className="mr-info-banner">
        <div className="mr-info-item">
          <span className="mr-info-label">मंडळ अधिकार्याचे नाव</span>
          <span className="mr-info-value">श्री यशवंतराव माने</span>
        </div>
        <div className="mr-info-item">
          <span className="mr-info-label">मंडळाचे नाव</span>
          <span className="mr-info-value">{selection.circleName || '—'}</span>
        </div>
        <div className="mr-info-item">
          <span className="mr-info-label">संपर्क क्र.</span>
          <span className="mr-info-value">9960718207</span>
        </div>
        {selection.villageName && (
          <div className="mr-info-item">
            <span className="mr-info-label">निवडलेले गाव</span>
            <span className="mr-info-value">{selection.villageName}</span>
          </div>
        )}
      </div>

      {/* Data Table Card */}
      <div className="mr-card">
        <div className="mr-card-header">
          <h2 className="mr-card-title">इनाम व वतन जमिनीची नोंदवही</h2>
          <ExcelDownloadButton
            data={excelData}
            fileName="mandal_inam_vatan"
            sheetName="Inam Vatan Data"
            buttonText="Download Excel"
          />
        </div>

        <div className="mr-card-body" style={{ padding: 0 }}>
          <div className="mr-table-wrapper mr-table-wrapper--fit">
            <table className="mr-table mr-table--fit">
              <thead>
                {/* Row 1 */}
                <tr>
                  <th rowSpan="3">अ.क्र</th>
                  {visibleLocCols.map((c) => (
                    <th key={c.key} rowSpan="3">
                      {c.label}
                    </th>
                  ))}
                  <th rowSpan="3">इनाम वर्ग</th>
                  <th rowSpan="3">प्रकार आणि किती काळ चालू रहावयाची</th>
                  <th rowSpan="3">प्रत्येक वर्गातील चालु क्रमांक</th>
                 
                  <th rowSpan="3">सनद क्र.</th>
                  <th rowSpan="3">भूमापन क्रमांक आणि हिस्सा क्रमांक</th>
                  <th colSpan="3" style={groupHeaderStyle}>
                    निव्वळ लागवडी योग्य क्षेत्र
                  </th>
                  <th rowSpan="3">आकारणी (रु.पैसे)</th>
                  <th rowSpan="3">अकृषिक वापराखालील क्षेत्र</th>
                  <th rowSpan="3">आकारणी (रु.पैसे)</th>
                  <th colSpan="3" style={groupHeaderStyle}>
                    शासनाला येणे असलेली रक्कम
                  </th>
                  <th rowSpan="3">एकूण</th>
                  <th rowSpan="3">शेरा</th>
                </tr>

                {/* Row 2 */}
                <tr>
                  <th rowSpan="2" style={subHeaderStyle}>
                    लागवडक्षम क्षेत्र (हे.आर.चौमी)
                  </th>
                  <th rowSpan="2" style={subHeaderStyle}>
                    पोटखराब क्षेत्र (हे.आर.चौमी)
                  </th>
                  <th rowSpan="2" style={subHeaderStyle}>
                    एकूण क्षेत्र (हे.आर.चौमी)
                  </th>
                  <th rowSpan="2" style={subHeaderStyle}>
                    जुडी/सलामी
                  </th>
                  <th colSpan="2" style={{ ...subHeaderStyle, ...groupHeaderStyle }}>
                    जमाबंदी
                  </th>
                </tr>

                {/* Row 3 */}
                <tr>
                  <th style={subHeaderStyle}>दर</th>
                  <th style={subHeaderStyle}>आकारणी (रु.पैसे)</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={totalColumns} style={{ textAlign: 'center', padding: '20px' }}>
                      लोड होत आहे...
                    </td>
                  </tr>
                ) : reportData.length === 0 ? (
                  <tr>
                    <td colSpan={totalColumns} style={{ textAlign: 'center', padding: '20px' }}>
                      {!selection.selectedCircleCode &&
                      !(selection.districtCode && selection.talukaCode)
                        ? 'कृपया तालुका किंवा मंडळ निवडा'
                        : fetched
                          ? 'निवडलेल्या ठिकाणासाठी डेटा उपलब्ध नाही'
                          : 'डेटा पाहण्यासाठी "डेटा मिळवा" बटण दाबा'}
                    </td>
                  </tr>
                ) : (
                  reportData.map((row) => (
                    <tr key={`${row.id}-${row.srNo}`}>
                      <td>{row.srNo}</td>
                      {visibleLocCols.map((c) => (
                        <td key={c.key}>{show(row[c.key])}</td>
                      ))}
                      {FORM_COLUMNS.map((c) => (
                        <td key={c.key}>{cellValue(row, c)}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MandalNamuna5
