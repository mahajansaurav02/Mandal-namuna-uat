/* eslint-disable prettier/prettier */
import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Toast } from 'src/views/ui/Toast'
import ExcelDownloadButton from 'src/views/ui/ExcelDownloadButton'
import RoleWiseLocationFilter from 'src/components/RoleWiseLocationFilter'
import URLS from 'src/URLS'
import '../../../layout/ModernReport.css'
import api from 'src/api/api'

/* ------------------------------------------------------------------ */
/*  API headers (same pattern as your dashboard)                       */
/* ------------------------------------------------------------------ */
const getHeaders = (token) => ({
  Authorization: 'Bearer ' + token,
  Echdbname: '3y+6bSLaBNfOzEUWW3yXOA==',
  Echschemaname: '33gU8iw1FOl/D43LCQ6MhA==',
  Echhost: 'On3zPHeGPKNn95bKB26ZhA==',
  Mhrdbname: 'egt/yzXRlGH+dexGJKQ7yA==',
  Mhrhost: 'On3zPHeGPKNn95bKB26ZhA==',
  Mhrschemaname: 'jfxKEUeaSF6ew8mrXvUedg==',
  Servarthid: 'REVARPM8102',
})

const MandalNamuna4 = () => {
  /* ---------------- Selection from reusable RoleWiseLocationFilter ---------------- */
  const [selection, setSelection] = useState({
    village: '',
    villageName: '',
    sajja: '',
    sajjaName: '',
    revenueYear: '2026-27',
    talukaCode: '',
    circleCode: '',
  })

  /* ---------------- Report data ---------------- */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)

  /* ---------------- District code (needed for API) ---------------- */
  const districtCode = localStorage.getItem('districtCode') || ''
  const talukaName = localStorage.getItem('talukaName') || ''

  /* ---------------- Fetch report when village selected ---------------- */
  const fetchReport = async () => {
    if (!selection.village) return

    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const url = `${URLS.BaseURL}/reports/getForm6AReport?districtCode=${districtCode}&talukaCode=${selection.talukaCode}&cCode=${selection.village}`

      const res = await api.get(url)

      // Adjust the mapping to match the actual API response shape.
      // This is a safe fallback if the API returns an array directly.
      const rows = Array.isArray(res.data)
        ? res.data
        : res.data?.data || res.data?.result || []

      setReportData(
        rows.map((r, i) => ({
          id: r.id || i + 1,
          receivedDate: r.receivedDate || r.received_date || '-',
          propertyDesc: r.propertyDesc || r.property_desc || '-',
          mutationNo: r.mutationNo || r.mutation_no || '-',
          complainant: r.complainant || r.complainantName || '-',
          respondent: r.respondent || r.respondentName || '-',
          stayOrderDate: r.stayOrderDate || r.stay_order_date || '-',
          stayOrderDetail: r.stayOrderDetail || r.stay_order_detail || '-',
          finalOrder: r.finalOrder || r.final_order || 'प्रलंबित',
          recordSentDate: r.recordSentDate || r.record_sent_date || '-',  
        }))
      )
    } catch (err) {
      console.error('getForm6AReport error:', err)
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  // Auto-fetch whenever village or revenue year changes
  useEffect(() => {
    if (selection.village) fetchReport()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection.village, selection.revenueYear])

  /* ---------------- Render ---------------- */
  return (
    <div className="mr-container">
      <Toast />

      {/* Page Header */}
      <div className="mr-page-header">
        <h1 className="mr-page-title">मंडळातील साजानिहाय विवादग्रस्त फेरफरांची नोंदवही</h1>
      </div>

      {/* Reusable role-wise location filter */}
      <RoleWiseLocationFilter onChange={setSelection} initialRevenueYear="2026-27" />

      {/* Info Banner */}
      <div className="mr-info-banner">
        <div className="mr-info-item">
          <span className="mr-info-label">मंडळ अधिकार्याचे नाव</span>
          <span className="mr-info-value">श्री यशवंतराव माने</span>
        </div>
        <div className="mr-info-item">
          <span className="mr-info-label">मंडळाचे नाव</span>
          <span className="mr-info-value">{talukaName || '—'}</span>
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
          <h2 className="mr-card-title">विवादग्रस्त फेरफरांची नोंदवही</h2>
          <ExcelDownloadButton
            data={reportData}
            fileName="mandal_disputed_mutations"
            sheetName="Disputed Mutations"
            buttonText="Download Excel"
          />
        </div>

        <div className="mr-card-body" style={{ padding: 0 }}>
          <div className="mr-table-wrapper mr-table-wrapper--fit">
            <table className="mr-table mr-table--fit">
              <thead>
                <tr>
                  <th>अ.क्र</th>
                  <th>मं अ. कडे प्रकरण प्राप्त झाल्याचा दिनांक</th>
                  <th>गाव/साझा आणि मिळकतीचे वर्णन</th>
                  <th>फेरफार क्र.</th>
                  <th>वादीचे नाव, पत्ता व संपर्क क्र</th>
                  <th>प्रतिवादीचे नाव, पत्ता व संपर्क क्र</th>
                  <th>अंतरिम स्थगिती मिळाली असल्यास आदेशाचा दिनांक व मुदत / कालावधी</th>
                  <th>अंतरिम स्थगिती मिळाली असल्यास आदेशाचा दिनांक</th>
                  <th>प्रकरणावर अंतिम आदेश पारीत केल्याचा तपशील व दिनांक</th>
                  <th>अभिलेख कक्षाकडे पाठविल्या चा दिनांक</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: '20px' }}>
                      लोड होत आहे...
                    </td>
                  </tr>
                ) : reportData.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: '20px' }}>
                      {selection.village
                        ? 'निवडलेल्या गावासाठी डेटा उपलब्ध नाही'
                        : 'कृपया गाव निवडा'}
                    </td>
                  </tr>
                ) : (
                  reportData.map((row, index) => (
                    <tr key={row.id}>
                      <td>{index + 1}</td>
                      <td>{row.receivedDate}</td>
                      <td>{row.propertyDesc}</td>
                      <td>{row.mutationNo}</td>
                      <td>{row.complainant}</td>
                      <td>{row.respondent}</td>
                      <td>{row.stayOrderDate}</td>
                      <td>{row.stayOrderDetail}</td>
                      <td>{row.finalOrder}</td>
                      <td>{row.recordSentDate}</td>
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

export default MandalNamuna4