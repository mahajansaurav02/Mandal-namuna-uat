import React from 'react'
import {
  cilDescription,
  cilSpeedometer,
  cilSpreadsheet,
  cilApplicationsSettings,
  cilLibraryBuilding,
  cilTransfer,
  cilListRich,
  cilSettings,
  cilChart,
  cilBarChart,
} from '@coreui/icons'
import CIcon from '@coreui/icons-react'

const getRoles = () => {
  try {
    const raw = localStorage.getItem('roles')
    if (!raw) return []
    const trimmed = raw.trim()

    if (trimmed.startsWith('[')) {
      const parsed = JSON.parse(trimmed)
      return Array.isArray(parsed) ? parsed : []
    }

    return trimmed
      .split(',')
      .map((r) => r.replace(/^["']|["']$/g, '').trim())
      .filter(Boolean)
  } catch (e) {
    console.error('Failed to parse roles from localStorage:', e)
    return []
  }
}

// ✅ Build the nav from CURRENT localStorage — called every time the
//    sidebar/header reads the nav, so it always reflects the logged-in role.
export const getNav = () => {
  const roles = getRoles()
  const isMandalAdhikari = roles.includes('ROLE_MANDAL_ADHIKARI')
  // console.log('[_nav.js] roles =', roles, 'isMandalAdhikari =', isMandalAdhikari)

  return [
    {
      name: 'Dashboard',
      to: '/dashboard',
      icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
    },
    {
      name: 'MIS',
      to: '/Mandal_Office/mis',
      icon: <CIcon icon={cilBarChart} customClassName="nav-icon" />,
    },
    {
      name: 'मंडळ अहवाल',
      icon: <CIcon icon={cilChart} customClassName="nav-icon" />,
      items: [
        {
          name: <span style={{ fontSize: '13px' }}>कार्यरत ग्रा.म. अधिकारी माहिती अहवाल</span>,
          to: '/Mandal_Office/mandal-namuna-1',
          icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
        },
        {
          name: <span style={{ fontSize: '13px' }}>शासकीय मालमत्ता नोंदवही</span>,
          to: '/Mandal_Office/mandal-namuna-2',
          icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
        },
        {
          name: <span style={{ fontSize: '13px' }}>आवक जावक नोंदवही</span>,
          to: '/Mandal_Office/mandal-namuna-3',
          icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
        },
        {
          name: <span style={{ fontSize: '13px' }}>साजानिहाय विवादग्रस्त फेरफारांची नोंदवही</span>,
          to: '/Mandal_Office/mandal-namuna-4',
          icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
        },
        {
          name: <span style={{ fontSize: '13px' }}>इनाम व वतन जमिनीची नोंदवही</span>,
          to: '/Mandal_Office/mandal-namuna-5',
          icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
        },
        {
          name: <span style={{ fontSize: '13px' }}>शासकीय जमिनीची नोंदवही</span>,
          to: '/Mandal_Office/mandal-namuna-6',
          icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
        },
        {
          name: (
            <span style={{ fontSize: '13px' }}>
              शासनाने निहित केलेल्या विविध जमिनीची नोंदवही (ब)
            </span>
          ),
          to: '/Mandal_Office/mandal-namuna-6-b',
          icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
        },
      ],
    },
    // 🔒 ONLY for ROLE_MANDAL_ADHIKARI
    ...(isMandalAdhikari
      ? [
          {
            name: 'Master Form',
            icon: <CIcon icon={cilApplicationsSettings} customClassName="nav-icon" />,
            items: [
              {
                name: <span style={{ fontSize: '13px' }}>आवक जावक नोंदवाहि नमूना</span>,
                to: '/Mandal_Office/avakjavakform',
                icon: <CIcon icon={cilTransfer} customClassName="nav-icon" />,
              },
              {
                name: <span style={{ fontSize: '13px' }}>शासकीय मालमत्ता वही नमूना</span>,
                to: '/Mandal_Office/shaskiymalmattavahiform',
                icon: <CIcon icon={cilLibraryBuilding} customClassName="nav-icon" />,
              },
            ],
          },
        ]
      : []),
  ]
}

// ✅ Default export: a Proxy that forwards array operations (`.map`, `.filter`,
//    `for..of`, `length`, indexing) to a FRESH getNav() call every time.
const navProxy = new Proxy([], {
  get(_target, prop) {
    const nav = getNav()
    const value = nav[prop]
    // bind methods (map/filter/etc.) to the real array so `this` is correct
    return typeof value === 'function' ? value.bind(nav) : value
  },
  ownKeys() {
    return Reflect.ownKeys(getNav())
  },
  getOwnPropertyDescriptor(_target, prop) {
    const nav = getNav()
    return Reflect.getOwnPropertyDescriptor(nav, prop)
  },
  has(_target, prop) {
    return prop in getNav()
  },
})

export default navProxy
