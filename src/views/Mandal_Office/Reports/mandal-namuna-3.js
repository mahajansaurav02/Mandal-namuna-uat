/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useCallback } from 'react'
import { Toast } from 'src/views/ui/Toast'
import ExcelDownloadButton from 'src/views/ui/ExcelDownloadButton'
import '../../../layout/ModernReport.css'
import Cookies from 'js-cookie'
import api from 'src/api/api'

const API_BASE = 'http://115.124.110.193:8091/echawdi/api/inwardOutward'

// ─── TODO: replace with value from your auth / user context ───
const SEVARTH_ID = localStorage.getItem('servarthId') || 'REVSBAM8601' // default for testing
const AUTH_TOKEN = Cookies.get('accessToken') || null

const formatDate = (value) => {
  if (!value) return '-'
  const d = new Date(value)
  if (isNaN(d.getTime())) return value // fall back to raw value
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

const MandalNamuna3 = () => {
  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ─── Fetch data from API ───
  const fetchData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const url = `${API_BASE}/getBySevarthId?sevarthId=${encodeURIComponent(
        SEVARTH_ID
      )}`

      // `api.get` returns the parsed response body directly (not a fetch Response).
      const json = await api.get(url, {
        // headers: {
        //   Accept: 'application/json',
        //   Authorization: `Bearer ${AUTH_TOKEN}`,
        // },
      })

      // Handle possible response wrappers:
      //   []                         → direct array
      //   { data: [] }               → wrapped in data
      //   { content: [] }            → wrapped in content
      const rows = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.content)
        ? json.content
        : []

      // Normalise into the shape the table expects.
      // Field mapping from the API response:
      //   receivedBy            → receivedFrom
      //   letterNumber          → letterNo
      //   letterReceivedDate    → letterDate
      //   actionRemarks         → subject
      //   deliveredPersonName   → sentTo
      //   deliveredDate         → sentDate
      //   recordSequenceNumber  → registerNo
      const mapped = rows.map((row, idx) => ({
        id:
          row.id ??
          row.recordId ??
          row.inwardOutwardId ??
          `row-${idx}`, // stable fallback (avoid crypto.randomUUID — not in all envs)
        receivedFrom: row.receivedBy ?? '-',
        letterNo: row.letterNumber ?? '-',
        letterDate: formatDate(row.letterReceivedDate),
        subject: row.actionRemarks ?? '-',
        sentTo: row.deliveredPersonName ?? '-',
        sentDate: formatDate(row.deliveredDate),
        registerNo: row.recordSequenceNumber ?? '-',
      }))

      console.log(mapped, 'check mapped data ')
      setReportData(mapped)
    } catch (err) {
      console.error('Fetch error:->', err)
      setError(err.message || 'माहिती आणताना त्रुटी आली.')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Load on mount
  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <div className="mr-container">
      <Toast />

      {/* Page Header */}
      <div className="mr-page-header">
        <h1 className="mr-page-title">मंडळातील आवक जावक नोंदवही</h1>
      </div>

      {/* Filter Card */}
      <div className="mr-card">
        <div className="mr-card-body">
          <div className="mr-filter-grid">
            <div className="mr-form-group">
              <label className="mr-form-label">जिल्हा</label>
              <input type="text" className="mr-input" value="नागपूर" disabled />
            </div>

            <div className="mr-form-group">
              <label className="mr-form-label">तालुका</label>
              <input type="text" className="mr-input" value="कुही" disabled />
            </div>

            <div className="mr-form-group">
              <label className="mr-form-label">मंडळ</label>
              <select className="mr-input">
                <option value="">-- निवडा --</option>
                <option value="111">Mandal 1</option>
                <option value="112">Mandal 2</option>
              </select>
            </div>

            <div className="mr-form-group">
              <label className="mr-form-label">साझा</label>
              <select className="mr-input">
                <option value="">-- निवडा --</option>
                <option value="111">sajja 1</option>
                <option value="112">sajja 2</option>
                <option value="113">sajja 3</option>
              </select>
            </div>

            <div className="mr-form-group">
              <label className="mr-form-label">गाव</label>
              <select className="mr-input">
                <option value="">-- निवडा --</option>
                <option value="111">111</option>
              </select>
            </div>

            <div className="mr-form-group">
              <label className="mr-form-label">महसुल वर्ष</label>
              <select className="mr-input">
                <option value="">-- निवडा --</option>
                <option value="2023-24">2023-24</option>
                <option value="2024-25">2024-25</option>
                <option value="2025-26">2025-26</option>
              </select>
            </div>

            <div className="mr-form-group">
              <button
                className="mr-btn-primary"
                onClick={fetchData}
                disabled={loading}
              >
                {loading ? 'Loading…' : 'Show Data'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="mr-info-banner">
        <div className="mr-info-item">
          <span className="mr-info-label">मंडळ अधिकार्याचे नाव</span>
          <span className="mr-info-value">श्री यशवंतराव माने</span>
        </div>
        <div className="mr-info-item">
          <span className="mr-info-label">मंडळाचे नाव</span>
          <span className="mr-info-value">हवेली</span>
        </div>
        <div className="mr-info-item">
          <span className="mr-info-label">संपर्क क्र.</span>
          <span className="mr-info-value">9960718207</span>
        </div>
      </div>

      {/* Data Table Card */}
      <div className="mr-card">
        <div className="mr-card-header">
          <h2 className="mr-card-title">आवक जावक नोंदवही</h2>
          <ExcelDownloadButton
            data={reportData}
            fileName="mandal_inward_outward"
            sheetName="Inward Outward"
            buttonText="Download Excel"
            disabled={loading || reportData.length === 0}
          />
        </div>

        <div className="mr-card-body" style={{ padding: 0 }}>
          <div className="mr-table-wrapper">
            <table className="mr-table">
              <thead>
                <tr>
                  <th>अ.क्र</th>
                  <th>पत्रव्यवहार कोणाकडुन मिळाला</th>
                  <th>पत्रव्यवहाराचा क्रमांक</th>
                  <th>पत्रव्यवहाराचा दिनांक</th>
                  <th>थोडक्यात विषय व करावयाची कार्यवाही</th>
                  <th>पत्रव्यवहार कोणाकडे निर्गमित केला</th>
                  <th>निर्गमित केल्याचा दिनांक</th>
                  <th>अ, ब, क, ड सूचीत अभिलिखित केल्याचा क्रमांक</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={8} className="mr-table-empty">
                      माहिती लोड होत आहे…
                    </td>
                  </tr>
                )}

                {!loading && error && (
                  <tr>
                    <td
                      colSpan={8}
                      className="mr-table-empty"
                      style={{ color: '#d32f2f' }}
                    >
                      {error}
                    </td>
                  </tr>
                )}

                {!loading && !error && reportData.length === 0 && (
                  <tr>
                    <td colSpan={8} className="mr-table-empty">
                      नोंदी उपलब्ध नाहीत.
                    </td>
                  </tr>
                )}

                {!loading &&
                  !error &&
                  reportData.map((row, index) => (
                    <tr key={row.id}>
                      <td>{index + 1}</td>
                      <td>{row.receivedFrom}</td>
                      <td>{row.letterNo}</td>
                      <td>{row.letterDate}</td>
                      <td>{row.subject}</td>
                      <td>{row.sentTo}</td>
                      <td>{row.sentDate}</td>
                      <td>{row.registerNo}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MandalNamuna3