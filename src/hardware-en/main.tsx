import React from 'react'
import {createRoot} from 'react-dom/client'
import HardwareEnglish from './HardwareEnglish'
import '../hardware/hardware.css'
import './english.css'
createRoot(document.getElementById('root')!).render(<React.StrictMode><HardwareEnglish/></React.StrictMode>)
