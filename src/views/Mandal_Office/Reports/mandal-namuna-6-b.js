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

/* ------------------------------------------------------------------ */
/*  Form 1C columns — same order as eChawadi Report1C                  */
/* ------------------------------------------------------------------ */
const FORM_COLUMNS = [
  { key: 'surveyNumber', label: 'भूमापन क्रमांक' },
  { key: 'khataOwnerName', label: 'भोगवटादाराचे नाव' },
  { key: 'totalAreaH', label: 'क्षेत्र (हे.आर.चौमी)' },
  { key: 'assessment', label: 'आकारणी (रु.पैसे)' },
  { key: 'termsOfGrant', label: 'जमीन कोणत्या शर्तीवर प्रदान करण्‍यात आली आहे' },
  { key: 'aadeshOnDate', label: 'जमीन प्रदानाचा आदेश क्रमांक व दिनांक' },
  { key: 'purposeOfLandIntended', label: 'जमीन ज्‍या कारणास्‍तव निहीत केली आहे त्‍या उपयोगाचे प्रयोजन' },
  { key: 'nameOfVillagePanchayat', label: 'निहित केलेल्‍या प्राधिकरणाचे नाव उदा. नगरपालिका/ ग्रामपंचायत इ.' },
  { key: 'authorityCompetentToPermitTransferOfLand', label: 'जमीन हस्‍तांतरणास परवानगी देण्‍यास सक्षम प्राधिकारी' },
  {
    key: 'detailsOfUnclaimedAmount',
    label: 'शासनास भरावी लागणारी अनार्जित रक्‍कम /नजराणा/ कब्‍जेहक्‍काच्या रक्‍कमेचा तपशिल',
  },
  {
    key: 'breachOfCondition',
    label: 'सक्षम प्राधिकार्‍याचे विक्री परवानगी/ शर्तभंग प्रकरणी आदेश पारीत झाले असल्‍यास त्‍याचा क्रमांक व दिनांक',
  },
  { key: 'inspectingOfficer', label: 'तपासणी अधिकारी व तपासणीचा दिनांक' },
  { key: 'remarks', label: 'शेरा' },
]

/* ------------------------------------------------------------------ */
/*  १क sections — rows are grouped by r.clause                          */
/* ------------------------------------------------------------------ */
const CLAUSES = [
  { id: '1', title: '१क(१)-मुंबइ कुळ्वाहिवाट व शेत जमीन अधिनियम १९४८ चे कलम ३२ ग अन्वये विक्री झालेल्या जमिनी' },
  { id: '2', title: '१क(२)-वेगवेगळ्या इनाम व वतन जमिनी (देवस्तान जमिनी वगळून)' },
  {
    id: '3',
    title:
      '१क(३)-महाराष्ट्र जमिन महसूल अधिनियम, १९६६ अंतर्गत विविध योजने अंतर्गत प्रदान/ अतिक्रमण नियमानुकूल केलेल्या जमिनी (भूमिहीन, शेतमजुर, स्वातंत्र्य सैनिक इ.)',
  },
  {
    id: '4',
    title:
      '१क(४)-महाराष्ट्र जमिन महसूल अधिनियम, १९६६ अंतर्गत विविध योजने अंतर्गत प्रदान/ आतिक्रमण नियमांनुकूल केलेल्या जमिनी (गृह निर्माण संस्था, औद्यागिक आस्थापना, शैक्षणिक संस्था, विशेष वसाहत प्रकल्प इ.)',
  },
  { id: '5', title: '१क(५)-महाराष्ट्र शेत जमिन कमाल धारणा अधिनियम, १९६१ अंतर्गत वाटप केलेल्या जमिनी' },
  {
    id: '6',
    title:
      '१क(६)-महानगरपालिका, नगरपालिका व विविध प्राधिकारण यांच्या विकास आराखड्यात समाविष्ट असलेल्या जमिनी अथवा ग्रामपंचायतीकडे गुरचरण अथवा इतर प्रयोजनासाठी वर्ग केलेल्या जमिनी',
  },
  { id: '7', title: '१क(७)-देवस्थान इनाम जमिनी' },
  { id: '8', title: '१क(८)-आदिवासी खातेदारांचा जमिनी, महाराष्ट्र जमिनी महसूल अधिनियम, १९६६ च्या कलम ३६ अ प्रमाणे' },
  { id: '9', title: '१क(९)-महाराष्ट्र पुनर्वसन अधिनियम, १९९९ च्या कलम १६ अन्वये प्रदान केलेल्या जमिनी' },
  { id: '10', title: '१क(१०)-भाडेपट्याने दिलेल्या शासकीय जमिनी' },
  { id: '11', title: '1क(११)-भूदान व ग्रामदान अंतर्गत दिलेल्या जमिनी' },
  { id: '12', title: '१क(१२)-महाराष्ट्र खाजगी वने(संपादन) अधिनियम, १९६१ अन्वये चौकशीसाठी प्रलंबित असलेल्या जमिनी' },
  { id: '13', title: '1क(१३)-भूमिधारी हक्कान्वये' },
  {
    id: '14',
    title:
      '१क(१४)-महाराष्ट्र शेतजमीन (जमिन धरणेची कमाल मर्यादा) अधिनियम, १९६१ अंतर्गत कमाल मर्यादेपेक्षा अधिक धारण करण्यास सूट दिलेल्या जमिनी',
  },
  { id: '15', title: '१क(१५)-भूसंपादन अधिनियमान्वये संपादित केलेल्या जमिनी' },
  { id: '16', title: '१क(१६)-वक्फ जमिनी' },
]

const sectionRowStyle = { color: 'red', textAlign: 'left', fontWeight: 600 }
const nirankRowStyle = { textAlign: 'center', color: '#98a2b3', fontStyle: 'italic' }
const messageRowStyle = { textAlign: 'center', padding: '20px' }

const MandalNamuna6b = () => {
  /* ---------------- Selection from RoleWiseLocationFilter ---------------- */
  const [selection, setSelection] = useState({
    village: '',
    villageName: '',
    villageCodes: [],
    sajja: '',
    sajjaName: '',
    districtCode: '',
    districtName: '',
    talukaCode: '',
    talukaName: '',
    circleCode: '',
    circleName: '',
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
      selection.sajja,
      selection.village,
    ])
    setReportData([])
    setFetched(false)
  }, [
    selection.districtCode,
    selection.talukaCode,
    selection.circleCode,
    selection.sajja,
    selection.village,
  ])

  /* ---------------- Fetch on "डेटा मिळवा" ---------------- */
  const fetchReport = async () => {
    const districtCode = String(
      selection.districtCode || localStorage.getItem('districtCode') || '',
    )
    const talukaCode = String(selection.talukaCode || localStorage.getItem('talukaCode') || '')
    const requestedLocation = JSON.stringify([
      selection.districtCode,
      selection.talukaCode,
      selection.circleCode,
      selection.sajja,
      selection.village,
    ])
    let requestBody

    if (selection.villageCodes?.length) {
      const ccodes = selection.villageCodes
        .map((village) => String(village.ccode || '').trim())
        .filter(Boolean)
        .map((ccode) => ({ ccode }))

      if (ccodes.length === 0) {
        warningToast('निवडलेल्या ठिकाणासाठी गावांची यादी उपलब्ध नाही')
        return
      }
      requestBody = { ccodes }
    } else if (!selection.circleCode && districtCode && talukaCode) {
      requestBody = { districtCode, talukaCode }
    } else {
      warningToast('कृपया तालुका किंवा गाव निवडा')
      return
    }

    setLoading(true)
    try {
      const url = `${URLS.BaseURL}/form1c/getForm1CReportByTalukaOrCCodes`
      const res = await api.post(url, requestBody, {
        headers: { 'Content-Type': 'application/json' },
      })
      // Ignore results from a request for a location that has since changed.
      if (latestLocation.current !== requestedLocation) return

      const rows = res.data?.form1CData || []
      setReportData(
        rows.map((r, i) => {
          const row = {
            id: r.id ?? i + 1,
            clause: isEmpty(r.clause) ? '' : String(r.clause).trim(),
            surveyNumber:
              r.hissaNo == null || String(r.hissaNo).trim() === '' ? r.pin : r.pin + '/' + r.hissaNo,
            khataOwnerName: r.khataOwnerName,
            totalAreaH: r.totalAreaH,
            assessment: r.assessment,
            termsOfGrant: r.termsOfGrant,
            aadeshOnDate: r.aadeshOnDate,
            purposeOfLandIntended: r.purposeOfLandIntended,
            nameOfVillagePanchayat: r.nameOfVillagePanchayat,
            authorityCompetentToPermitTransferOfLand: r.authorityCompetentToPermitTransferOfLand,
            detailsOfUnclaimedAmount: r.detailsOfUnclaimedAmount,
            breachOfCondition: r.breachOfCondition,
            inspectingOfficer: r.inspectingOfficer,
            remarks: r.remarks,
          }
          // Location columns = values selected in the dropdowns
          LOCATION_COLUMNS.forEach((c) => {
            row[c.key] = selection[c.key] || ''
          })
          return row
        }),
      )

      setFetched(true)
      if (rows.length > 0) successToast('Records Fetched!!')
      else infoToast('निवडलेल्या ठिकाणासाठी डेटा उपलब्ध नाही')
    } catch (err) {
      console.error('getForm1CReportByTalukaOrCCodes error:', err)
      errorToast(err?.response?.data?.message || 'डेटा मिळवताना त्रुटी आली')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  /* ---------------- Rows grouped by १क clause ---------------- */
  const sections = useMemo(
    () => CLAUSES.map((c) => ({ ...c, rows: reportData.filter((r) => r.clause === c.id) })),
    [reportData],
  )

  /* ---------------- Excel: one flat row per record, in table order ---------------- */
  const excelData = useMemo(
    () =>
      sections.flatMap((section) =>
        section.rows.map((row, index) => {
          const out = { 'प्रकार (१क)': section.title, 'अ.क्र': index + 1 }
          visibleLocCols.forEach((c) => {
            out[c.label] = show(row[c.key])
          })
          FORM_COLUMNS.forEach((c) => {
            out[c.label] = show(row[c.key])
          })
          return out
        }),
      ),
    [sections, visibleLocCols],
  )

  /* ---------------- Table body ---------------- */
  const renderBody = () => {
    if (loading) {
      return (
        <tr>
          <td colSpan={totalColumns} style={messageRowStyle}>
            लोड होत आहे...
          </td>
        </tr>
      )
    }
    if (!fetched) {
      return (
        <tr>
          <td colSpan={totalColumns} style={messageRowStyle}>
            {!selection.circleCode && !(selection.districtCode && selection.talukaCode)
              ? 'कृपया तालुका किंवा गाव निवडा'
              : 'डेटा पाहण्यासाठी "डेटा मिळवा" बटण दाबा'}
          </td>
        </tr>
      )
    }
    if (reportData.length === 0) {
      return (
        <tr>
          <td colSpan={totalColumns} style={messageRowStyle}>
            निवडलेल्या ठिकाणासाठी डेटा उपलब्ध नाही
          </td>
        </tr>
      )
    }

    return sections.map((section) => (
      <React.Fragment key={section.id}>
        <tr>
          <td colSpan={totalColumns} style={sectionRowStyle}>
            {section.title}
          </td>
        </tr>
        {section.rows.length === 0 ? (
          <tr>
            <td colSpan={totalColumns} style={nirankRowStyle}>
              निरंक
            </td>
          </tr>
        ) : (
          section.rows.map((row, index) => (
            <tr key={`${section.id}-${row.id}-${index}`}>
              <td>{index + 1}</td>
              {visibleLocCols.map((c) => (
                <td key={c.key}>{show(row[c.key])}</td>
              ))}
              {FORM_COLUMNS.map((c) => (
                <td key={c.key}>{show(row[c.key])}</td>
              ))}
            </tr>
          ))
        )}
      </React.Fragment>
    ))
  }

  /* ---------------- Render ---------------- */
  return (
    <div className="mr-container">
      <Toast />

      {/* Page Header */}
      <div className="mr-page-header">
        <h1 className="mr-page-title">मंडळातील शासनाने निहित केलेल्या विविध जमिनीची नोंदवही</h1>
      </div>

      {/* Reusable role-wise location filter (Form 1C has no revenue year) */}
      <RoleWiseLocationFilter onChange={setSelection} roleLevel={roleLevel} showRevenueYear={false}>
        <button
          className="mr-btn-primary"
          onClick={fetchReport}
          disabled={
            loading ||
            (selection.circleCode
              ? !selection.villageCodes?.length
              : !(selection.districtCode && selection.talukaCode))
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
          <h2 className="mr-card-title">शासनाने निहित केलेल्या विविध जमिनीची नोंदवही</h2>
          <ExcelDownloadButton
            data={excelData}
            fileName="mandal_nihit_jamin"
            sheetName="Nihit Jamin"
            buttonText="Download Excel"
          />
        </div>

        <div className="mr-card-body" style={{ padding: 0 }}>
          {/* Fit-to-screen: text wraps in cells, no horizontal scrollbar */}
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
                  {FORM_COLUMNS.map((c) => (
                    <th key={c.key}>{c.label}</th>
                  ))}
                </tr>
                {/* Column numbers, as in eChawadi */}
                <tr>
                  {FORM_COLUMNS.map((c, i) => (
                    <th key={c.key} style={{ fontSize: '0.75rem', textAlign: 'center' }}>
                      {i + 1}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>{renderBody()}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MandalNamuna6b
