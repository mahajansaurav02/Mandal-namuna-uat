/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useMemo } from 'react'
import { Toast, successToast, errorToast } from 'src/views/ui/Toast'
import ExcelDownloadButton from 'src/views/ui/ExcelDownloadButton'
import RoleWiseLocationFilter from 'src/components/RoleWiseLocationFilter'
import { getRoleLevel, getLocationColumns, LOCATION_COLUMNS } from 'src/utils/roles'
import URLS from 'src/URLS'
import api from 'src/api/api'
import '../../../layout/ModernReport.css'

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

const MandalNamuna6 = () => {
  /* ---------------- Selection from RoleWiseLocationFilter ---------------- */
  const [selection, setSelection] = useState({
    village: '',
    villageName: '',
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
  })

  /* ---------------- Report data ---------------- */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)

  /* ---------------- Role-wise columns ---------------- */
  const roleLevel = useMemo(() => getRoleLevel(), [])
  const visibleLocCols = useMemo(() => getLocationColumns(roleLevel), [roleLevel])
  const totalColumns = 1 + visibleLocCols.length + FORM_COLUMNS.length

  /* ---------------- Fetch report when village selected ---------------- */
  const fetchReport = async () => {
    if (!selection.village) return

    setLoading(true)
    try {
      const districtCode = selection.districtCode || localStorage.getItem('districtCode') || ''
      const talukaCode = selection.talukaCode || localStorage.getItem('talukaCode') || ''
      const url = `${URLS.BaseURL}/form1b/getForm1BReport?districtCode=${districtCode}&talukaCode=${talukaCode}&cCode=${selection.village}`

      const res = await api.get(url)
      // Every location column (विभाग … गाव) gets the value selected in the dropdowns
      const locationFields = Object.fromEntries(
        LOCATION_COLUMNS.map((c) => [c.key, selection[c.key] || '']),
      )
      const rows = res.data?.form1BData || []

      setReportData(
        rows.map((r, i) => ({
          srNo: i + 1,
          // Location columns = values selected in the dropdowns
          ...locationFields,
          // Form 1B fields
          surveyNumber:
            r.hissaNo == null || String(r.hissaNo).trim() === '' ? r.pin : r.pin + '/' + r.hissaNo,
          totalAreaH: r.totalAreaH,
          assessedArea: r.assessedArea,
          assessment: r.assessment,
          unassessedArea: r.unassessedArea,
          publicRightsOfWayAndEasements: r.publicRightsOfWayAndEasements,
          remarks: r.remarks,
        })),
      )
      successToast('Records Fetched!!')
    } catch (err) {
      console.error('getForm1BReport error:', err)
      errorToast('डेटा मिळवताना त्रुटी आली')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selection.village) fetchReport()
    else setReportData([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection.village])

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
      />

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
                      {selection.village
                        ? 'निवडलेल्या गावासाठी डेटा उपलब्ध नाही'
                        : 'कृपया गाव निवडा'}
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
