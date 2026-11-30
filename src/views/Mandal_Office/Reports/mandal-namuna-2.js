/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useCallback } from 'react'
import { Toast } from 'src/views/ui/Toast'
import ExcelDownloadButton from 'src/views/ui/ExcelDownloadButton'
import '../../../layout/ModernReport.css'
import api from 'src/api/api'

// ── Toast helper ─────────────────────────────────────────────
// If your project uses react-toastify, this works out of the box.
// If you use a custom toast, replace the body of showToast().
let toast
try {
  // eslint-disable-next-line global-require
  toast = require('react-toastify').toast
} catch {
  toast = null
}
const showToast = (type, message) => {
  if (toast && typeof toast[type] === 'function') {
    toast[type](message)
  } else {
    // eslint-disable-next-line no-console
    console.log(`[toast:${type}]`, message)
  }
}
// ─────────────────────────────────────────────────────────────

const API_BASE = 'http://115.124.110.193:8091/echawdi/api/mandalNamuna'

// ─── TODO: replace with value from your auth / user context ───
const SEVARTH_ID = localStorage.getItem('servarthId') || null

const formatDate = (value) => {
  if (!value) return '-'
  const d = new Date(value)
  if (isNaN(d.getTime())) return value
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

const formatAmount = (value) => {
  if (value === null || value === undefined || value === '') return '-'
  const n = Number(value)
  return isNaN(n) ? value : n.toLocaleString('en-IN')
}

// Derive written-off status if API doesn't send one
const mapWrittenOffStatus = (row) => {
  if (row.writtenOffStatus) return row.writtenOffStatus
  if (row.depStatus) return row.depStatus
  const amt = Number(row.writtenOffAmount ?? 0)
  if (!amt) return 'निर्लेखित नाही'
  return 'निर्लेखित'
}

/**
 * Normalize whatever `api.get` returned into a plain array.
 * Supports:
 *   - Response-like objects (has .ok / .json / .text)
 *   - Already-parsed JSON: [] or { data: [] } or { content: [] }
 */
const normalizeResponse = async (response) => {
  // Case A: fetch-style Response object
  if (response && typeof response === 'object' && 'ok' in response && typeof response.json === 'function') {
    if (!response.ok) {
      let msg = `HTTP ${response.status}`
      try {
        const errJson = await response.json()
        msg = errJson?.message || errJson?.error || msg
      } catch {
        /* ignore */
      }
      throw new Error(msg)
    }
    // Read body safely (some mocks don't support text())
    const text =
      typeof response.text === 'function' ? await response.text() : ''
    const json = text ? JSON.parse(text) : await response.json()
    return json
  }

  // Case B: already-parsed JSON
  return response
}

const MandalNamuna2 = () => {
  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const url = `${API_BASE}/getBySevarthId?sevarthId=${encodeURIComponent(
        SEVARTH_ID
      )}`
      const rawResponse = await api.get(url, {
        // headers: {
        //   Accept: 'application/json',
        //   Authorization: `Bearer ${AUTH_TOKEN}`,
        // },
      })

      const json = await normalizeResponse(rawResponse)

      // Handle possible response shapes
      const rows = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.content)
        ? json.content
        : []

      const mapped = rows.map((row, idx) => ({
        id: row.id ?? row.mandalNamunaId ?? `row-${idx}`,
        description: row.propertyDescription ?? '-',
        // ⚠️ best-guess — confirm field name with backend
        authority: row.purchaseAuthority ?? row.authority ?? '-',
        quantity: row.quantity ?? '-',
        purchaseDate: formatDate(row.purchasedDate),
        certificate: row.authorisationCertificate ?? '-',
        // ⚠️ best-guess — confirm field name with backend
        depYear:
          row.writtenOffYear ?? row.writtenOffPeriod ?? row.depYear ?? '-',
        depStatus: mapWrittenOffStatus(row),
        depAmount: formatAmount(row.writtenOffAmount),
        recAmount: formatAmount(row.collectedAmount),
        treasuryDate: formatDate(row.dateOfDepositInTreasury),
        balanceQty: row.outstandingCollectionNumber ?? '-',
        balanceValue: formatAmount(row.outstandingCollectionAmount),
      }))

      setReportData(mapped)

      // ── Success toast ──
      if (mapped.length > 0) {
        showToast(
          'success',
          `माहिती यशस्वीरित्या मिळाली (${mapped.length} नोंदी)`
        )
      } else {
        showToast('info', 'कोणत्याही नोंदी आढळल्या नाहीत.')
      }
    } catch (err) {
      console.error('Fetch error:->', err)
      const msg = err?.message || 'माहिती आणताना त्रुटी आली.'
      setError(msg)
      setReportData([])
      showToast('error', msg)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <div className="mr-container">
      <Toast />

      <div className="mr-page-header">
        <h1 className="mr-page-title">
          मंडळ अधिकारी कार्यालयातील शासकीय मालमत्ता नोंदवही
        </h1>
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
              <button
                className="mr-btn-primary"
                onClick={fetchData}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="mr-spinner" aria-hidden="true" />
                    Loading…
                  </>
                ) : (
                  'Show Data'
                )}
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
          <h2 className="mr-card-title">शासकीय मालमत्ता नोंदवही</h2>
          <ExcelDownloadButton
            data={reportData}
            fileName="mandal_assets_report"
            sheetName="Assets Data"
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
                  <th>वस्तूचे वर्णन</th>
                  <th>खरेदीसाठी प्राधिकार</th>
                  <th>संख्या किंवा परिमाण</th>
                  <th>खरेदीची दिनांक</th>
                  <th>प्राधिकारपत्र किंवा प्रमाणक</th>
                  <th>निर्लेखण वर्ष कालावधी</th>
                  <th>निर्लेखण स्थिति</th>
                  <th>निर्लेखित केलेली रक्कम</th>
                  <th>वसुल केलेली रक्कम</th>
                  <th>वसूल रक्कम कोषागारत जमा दिनांक</th>
                  <th>शिल्लक संग्रह संख्या</th>
                  <th>शिल्लक संग्रह मूल्य</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={13} className="mr-table-empty">
                      <span className="mr-spinner" aria-hidden="true" />
                      &nbsp; माहिती लोड होत आहे…
                    </td>
                  </tr>
                )}

                {!loading && error && (
                  <tr>
                    <td
                      colSpan={13}
                      className="mr-table-empty"
                      style={{ color: '#d32f2f' }}
                    >
                      {error}
                    </td>
                  </tr>
                )}

                {!loading && !error && reportData.length === 0 && (
                  <tr>
                    <td colSpan={13} className="mr-table-empty">
                      नोंदी उपलब्ध नाहीत.
                    </td>
                  </tr>
                )}

                {!loading &&
                  !error &&
                  reportData.map((row, index) => (
                    <tr key={row.id}>
                      <td>{index + 1}</td>
                      <td>{row.description}</td>
                      <td>{row.authority}</td>
                      <td>{row.quantity}</td>
                      <td>{row.purchaseDate}</td>
                      <td>{row.certificate}</td>
                      <td>{row.depYear}</td>
                      <td>{row.depStatus}</td>
                      <td>{row.depAmount}</td>
                      <td>{row.recAmount}</td>
                      <td>{row.treasuryDate}</td>
                      <td>{row.balanceQty}</td>
                      <td>{row.balanceValue}</td>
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

export default MandalNamuna2