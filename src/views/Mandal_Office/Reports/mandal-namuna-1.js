
/* eslint-disable prettier/prettier */
import React, { useEffect, useState } from 'react'
import { Toast } from 'src/views/ui/Toast'
import ExcelDownloadButton from 'src/views/ui/ExcelDownloadButton'
import '../../../layout/ModernReport.css'
import RoleWiseLocationFilter from 'src/components/RoleWiseLocationFilter'
import api from 'src/api/api'

const API_URL =
  'http://115.124.110.193:8091/echawdi/api/mandalNamuna/getTalathiVillageDetails'

const MandalNamuna1 = () => {
  const districtCode = localStorage.getItem('districtCode') || ''

  const [selection, setSelection] = useState({
    village: '',
    villageName: '',
    sajja: '',
    sajjaName: '',
    revenueYear: '2026-27',
    districtCode: districtCode,
    talukaCode: '',
    circleCode: '',
  })

  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Fetch Talathi Village Details
  useEffect(() => {
    const talukaCode = selection.talukaCode
    const circleCode = selection.circleCode

    console.log('Selected Values:', {
      districtCode,
      talukaCode,
      circleCode,
    })

    // Validate required parameters
    if (!districtCode || !talukaCode || !circleCode) {
      setReportData([])
      setError('')
      setLoading(false)
      return
    }

    const controller = new AbortController()

    const fetchReport = async () => {
      try {
        setLoading(true)
        setError('')

        // Dynamic API parameters
        const params = new URLSearchParams({
          districtCode: String(districtCode),
          talukaCode: String(talukaCode),
          circleCode: String(circleCode),
        })

        console.log('API URL:', `${API_URL}?${params.toString()}`)

        // Axios GET API
        const response = await api.get(
          `${API_URL}?${params.toString()}`,
          {
            signal: controller.signal,
          }
        )

        console.log('API Response:', response.data)

        // Extract response data
        const apiData = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.data)
            ? response.data.data
            : []

        if (!apiData.length) {
          setReportData([])
          return
        }

        // Group data by Talathi and Sajja
        const groupedData = Object.values(
          apiData.reduce((acc, item) => {
            const key = `${item.servarthid || item.username}_${item.sajjaCode}`

            if (!acc[key]) {
              acc[key] = {
                id: key,
                officerName:
                  item.marathiname || item.fullname || '-',
                sajja: item.sajjaName || '-',
                villages: [],
                joinedDate: item.orderDate || null,
                email: item.emailId || '-',
                phone: item.mobileno || '-',
              }
            }

            // Add unique village names
            if (
              item.villageName &&
              !acc[key].villages.includes(item.villageName)
            ) {
              acc[key].villages.push(item.villageName)
            }

            return acc
          }, {})
        )

        console.log('Grouped Report Data:', groupedData)

        setReportData(groupedData)
      } catch (err) {
        if (
          err.name !== 'AbortError' &&
          err.name !== 'CanceledError'
        ) {
          console.error('Talathi API Error:', err)

          setError(
            err.response?.data?.message ||
            'माहिती प्राप्त करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.'
          )

          setReportData([])
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchReport()

    return () => {
      controller.abort()
    }
  }, [
    districtCode,
    selection.talukaCode,
    selection.circleCode,
  ])

  // Format Date
  const formatDate = (date) => {
    if (!date) return '-'

    // API date format: 2025-01-22 00:00:00.0
    const datePart = String(date).split(' ')[0]
    const parts = datePart.split('-')

    if (parts.length !== 3) return '-'

    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }

  // Excel Data
  const excelData = reportData.map((row, index) => ({
    'अ.क्र': index + 1,
    'ग्राम महसूल अधिकारी नाव': row.officerName,
    'गांव/साझा': row.sajja,
    'साझ्यातील गावे': row.villages.join(', '),
    'मंडळात रुजू दिनांक': formatDate(row.joinedDate),
    ईमेल: row.email,
    'संपर्क क्रमांक': row.phone,
  }))

  return (
    <div className="mr-container">
      <Toast />

      {/* Page Header */}
      <div className="mr-page-header">
        <h1 className="mr-page-title">
          मंडळ कार्यरत ग्राम महसूल अधिकारी माहिती अहवाल
        </h1>
      </div>

      {/* Village Selector */}
      <RoleWiseLocationFilter
        onChange={(values) => {
          console.log('Village Selector Values:', values)
          setSelection((prev) => ({
            ...prev,
            ...values,
          }))
        }}
        initialRevenueYear="2026-27"
      />

      {/* Data Table Card */}
      <div className="mr-card">
        <div className="mr-card-header">
          <h2 className="mr-card-title">अहवाल माहिती</h2>

          <ExcelDownloadButton
            data={excelData}
            fileName="mandal_talathi_report"
            sheetName="Mandal Data"
            buttonText="Download Excel"
          />
        </div>

        <div className="mr-card-body" style={{ padding: 0 }}>
          <div className="mr-table-wrapper mr-table-wrapper--fit">
            <table className="mr-table mr-table--fit">
              <thead>
                <tr>
                  <th>अ.क्र</th>
                  <th>ग्राम महसूल अधिकारी नाव</th>
                  <th>गांव/साझा</th>
                  <th>साझ्यातील गावे</th>
                  <th>मंडळात रुजू दिनांक</th>
                  <th>ईमेल</th>
                  <th>संपर्क क्रमांक</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center' }}>
                      माहिती लोड होत आहे...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td
                      colSpan="7"
                      style={{ textAlign: 'center', color: 'red' }}
                    >
                      {error}
                    </td>
                  </tr>
                ) : reportData.length > 0 ? (
                  reportData.map((row, index) => (
                    <tr key={row.id}>
                      <td>{index + 1}</td>
                      <td>{row.officerName}</td>
                      <td>{row.sajja}</td>
                      <td>{row.villages.join(', ')}</td>
                      <td>{formatDate(row.joinedDate)}</td>
                      <td>{row.email}</td>
                      <td>{row.phone}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center' }}>
                      माहिती उपलब्ध नाही
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MandalNamuna1
