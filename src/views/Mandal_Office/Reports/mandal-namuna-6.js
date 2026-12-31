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
/*  Columns                                                            */
/* ------------------------------------------------------------------ */
// Role-wise location columns (जिल्हा/तालुका/मंडळ/साजा/गाव) come from getLocationColumns()

// Common Form 1B columns (same as eChawadi VillageForm1BTable)
const FORM_COLUMNS = [
  { key: 'surveyNumber', label: 'भूमापन क्र' },
  { key: 'assessedArea', label: 'क्षेत्रफळ', group: 'आकारणी' },
  { key: 'assessment', label: 'आकारणी', group: 'आकारणी' },
  { key: 'unassessedArea', label: 'बिनआकारी क्षेत्र' },
  { key: 'publicRightsOfWayAndEasements', label: 'सार्वजनिक मार्गाधिकार आणि सुविधाधिकार' },
  { key: 'remarks', label: 'शेरा' },
]

const show = (v) => (v === null || v === undefined || String(v).trim() === '' ? '-' : v)

const SUMMARY_FIELDS = [
  'totalRecords',
  'pinCount',
  'totalArea',
  'totalUnassessedArea',
  'totalAssessedArea',
  'totalAssessment',
]

const getVillageCode = (row) => String(row.ccode ?? row.cCode ?? '').trim()

const getCode = (value) =>
  String((Array.isArray(value) ? value[0] : value) ?? '').trim()

const sumSummaryField = (rows, field) => {
  const values = rows
    .map((row) => row[field])
    .filter((value) => value !== null && value !== undefined && String(value).trim() !== '')
  if (!values.length) return null

  const numbers = values.map((value) => Number(String(value).replace(/,/g, '').trim()))
  if (numbers.some((value) => !Number.isFinite(value))) {
    throw new Error(`Invalid numeric value in Form 1B summary field "${field}"`)
  }

  const precision = Math.min(
    8,
    Math.max(...values.map((value) => (String(value).split('.')[1] || '').length)),
  )
  const scale = 10 ** precision
  const total = numbers.reduce((sum, value) => sum + Math.round(value * scale), 0) / scale
  return Number(total.toFixed(precision))
}

export const aggregateForm1BSummaryRows = (rows, villageMetadata, groupBy) => {
  const groups = new Map()

  rows.forEach((row, index) => {
    const village = villageMetadata.get(getVillageCode(row))
    const groupCode =
      groupBy === 'circle'
        ? getCode(row.circleCodes) || row.circleCode || village?.circleCode || ''
        : getCode(row.sajjaCodes) || row.sajjaCode || village?.sajjaCode || ''
    const normalizedCode = String(groupCode).trim()
    const groupKey = normalizedCode || getVillageCode(row) || `row-${index}`
    const groupName =
      groupBy === 'circle'
        ? (String(village?.circleCode || '').trim() === normalizedCode && village?.circleName) ||
          row.circleName ||
          row.mandalName ||
          normalizedCode
        : village?.sajjaName || row.sajjaName || normalizedCode

    if (!groups.has(groupKey)) {
      groups.set(groupKey, { groupName, rows: [] })
    }
    groups.get(groupKey).rows.push(row)
  })

  return Array.from(groups.values()).map((group) => {
    const totals = Object.fromEntries(
      SUMMARY_FIELDS.map((field) => [field, sumSummaryField(group.rows, field)]),
    )

    return {
      circleName: groupBy === 'circle' ? group.groupName : '',
      sajjaName: groupBy === 'sajja' ? group.groupName : '',
      villageName: '',
      surveyNumber: totals.pinCount ?? totals.totalRecords,
      assessedArea: totals.totalAssessedArea,
      assessment: totals.totalAssessment,
      unassessedArea: totals.totalUnassessedArea,
      publicRightsOfWayAndEasements: '',
      remarks: '',
    }
  })
}

const MandalNamuna6 = () => {
  /* ---------------- Selection from RoleWiseLocationFilter ---------------- */
  const [selection, setSelection] = useState({
    village: '',
    villageName: '',
    villageCodes: [],
    sajja: '',
    sajjaName: '',
    revenueYear: '2026-27',
    division: '',
    divisionName: '',
    districtCode: '',
    districtName: '',
    subDivision: '',
    subDivisionName: '',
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
  const hasSelectedCircle =
    selection.selectedCircleCode !== undefined
      ? Boolean(selection.selectedCircleCode)
      : Boolean(selection.circleCode)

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
    const districtCode = String(
      selection.districtCode || localStorage.getItem('districtCode') || '',
    )
    const talukaCode = String(selection.talukaCode || localStorage.getItem('talukaCode') || '')
    const isTalukaRequest = !selection.village && !hasSelectedCircle
    const requestedLocation = JSON.stringify([
      selection.districtCode,
      selection.talukaCode,
      selection.circleCode,
      selection.selectedCircleCode,
      selection.sajja,
      selection.village,
    ])
    let requestBody

    if (!selection.village) {
      if (isTalukaRequest) {
        if (!districtCode || !talukaCode) {
          warningToast('कृपया तालुका किंवा गाव निवडा')
          return
        }
        requestBody = { districtCode, talukaCode }
      } else if (selection.villageCodes?.length) {
        const ccodes = selection.villageCodes
          .map((village) => String(village.ccode || '').trim())
          .filter(Boolean)
          .map((ccode) => ({ ccode }))

        if (ccodes.length === 0) {
          warningToast('निवडलेल्या ठिकाणासाठी गावांची यादी उपलब्ध नाही')
          return
        }
        requestBody = { ccodes }
      } else {
        warningToast('कृपया तालुका किंवा गाव निवडा')
        return
      }
    }

    setLoading(true)
    try {
      let res
      if (selection.village) {
        const query = new URLSearchParams({
          districtCode,
          talukaCode,
          cCode: String(selection.village),
        })
        const url = `${URLS.BaseURL}/form1b/getForm1BReport?${query.toString()}`
        res = await api.get(url)
      } else {
        const url = `${URLS.BaseURL}/form1b/getForm1BSummaryReport`
        res = await api.post(url, requestBody, {
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (latestLocation.current !== requestedLocation) return

      // Every location column (विभाग … गाव) gets the value selected in the dropdowns
      const locationFields = Object.fromEntries(
        LOCATION_COLUMNS.map((c) => [c.key, selection[c.key] || '']),
      )
      const rows = Array.isArray(res.data)
        ? res.data
        : res.data?.form1BData || res.data?.form1bData || []
      const villageMetadata = new Map(
        (selection.villageCodes || []).map((village) => [String(village.ccode), village]),
      )
      let displayRows
      if (selection.village) {
        displayRows = rows.map((row) => ({ ...row, ...locationFields }))
      } else if (isTalukaRequest) {
        displayRows = aggregateForm1BSummaryRows(rows, villageMetadata, 'circle').map((row) => ({
          ...row,
          ...locationFields,
          circleName: row.circleName,
          sajjaName: '',
          villageName: '',
        }))
      } else if (selection.sajja) {
        displayRows = rows.map((row) => {
          const village = villageMetadata.get(getVillageCode(row))
          return {
            ...row,
            ...locationFields,
            sajjaName: selection.sajjaName || row.sajjaName || row.sajja_name || '',
            villageName: village?.villageName || row.villageName || row.village_name || '',
            surveyNumber: row.pinCount ?? row.totalRecords,
            assessedArea: row.totalAssessedArea,
            assessment: row.totalAssessment,
            unassessedArea: row.totalUnassessedArea,
          }
        })
      } else {
        displayRows = aggregateForm1BSummaryRows(rows, villageMetadata, 'sajja').map((row) => ({
          ...row,
          ...locationFields,
          sajjaName: row.sajjaName,
          villageName: '',
        }))
      }

      setReportData(
        displayRows.map((r, i) => ({
          srNo: i + 1,
          ...r,
          // Form 1B fields
          surveyNumber:
            r.surveyNumber ??
            (r.hissaNo == null || String(r.hissaNo).trim() === '' ? r.pin : r.pin + '/' + r.hissaNo),
          totalAreaH: r.totalAreaH,
          assessedArea: r.assessedArea ?? r.totalAssessedArea,
          assessment: r.assessment ?? r.totalAssessment,
          unassessedArea: r.unassessedArea ?? r.totalUnassessedArea,
          publicRightsOfWayAndEasements: r.publicRightsOfWayAndEasements,
          remarks: r.remarks,
        })),
      )
      setFetched(true)
      if (rows.length > 0) successToast('Records Fetched!!')
      else infoToast('निवडलेल्या ठिकाणासाठी डेटा उपलब्ध नाही')
    } catch (err) {
      console.error('Form 1B report fetch error:', err)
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
          const header = c.group ? `${c.group} - ${c.label}` : c.label
          out[header] = show(row[c.key])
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
        <h1 className="mr-page-title">मंडळातील शासकीय जमिनीची नोंदवही</h1>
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
            (hasSelectedCircle && !selection.villageCodes?.length) ||
            (!hasSelectedCircle &&
              !selection.village &&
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
          <span className="mr-info-value">
            {selection.circleName || '—'}
          </span>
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
          <h2 className="mr-card-title">शासकीय जमिनीची नोंदवही</h2>
          <ExcelDownloadButton
            data={excelData}
            fileName="mandal_government_land"
            sheetName="Government Land"
            buttonText="Download Excel"
          />
        </div>

        <div className="mr-card-body" style={{ padding: 0 }}>
          <div className="mr-table-wrapper mr-table-wrapper--fit">
            <table className="mr-table mr-table--fit">
              <thead>
                <tr>
                  <th rowSpan="2">अ.क्र</th>
                  {visibleLocCols.map((c) => (
                    <th key={c.key} rowSpan="2">
                      {c.label}
                    </th>
                  ))}
                  <th rowSpan="2">भूमापन क्र</th>
                  <th
                    colSpan="2"
                    style={{ textAlign: 'center', borderBottom: '1px solid var(--mr-border)' }}
                  >
                    आकारणी
                  </th>
                  <th rowSpan="2">बिनआकारी क्षेत्र</th>
                  <th rowSpan="2">सार्वजनिक मार्गाधिकार आणि सुविधाधिकार</th>
                  <th rowSpan="2">शेरा</th>
                </tr>
                <tr>
                  <th style={{ fontSize: '0.75rem' }}>क्षेत्रफळ</th>
                  <th style={{ fontSize: '0.75rem' }}>आकारणी</th>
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
                      {!hasSelectedCircle && !(selection.districtCode && selection.talukaCode)
                        ? 'कृपया तालुका किंवा गाव निवडा'
                        : fetched
                          ? 'निवडलेल्या ठिकाणासाठी डेटा उपलब्ध नाही'
                          : 'डेटा पाहण्यासाठी "डेटा मिळवा" बटण दाबा'}
                    </td>
                  </tr>
                ) : (
                  reportData.map((row) => (
                    <tr key={row.srNo}>
                      <td>{row.srNo}</td>
                      {visibleLocCols.map((c) => (
                        <td key={c.key}>{show(row[c.key])}</td>
                      ))}
                      {FORM_COLUMNS.map((c) => (
                        <td key={c.key}>{show(row[c.key])}</td>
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

export default MandalNamuna6
