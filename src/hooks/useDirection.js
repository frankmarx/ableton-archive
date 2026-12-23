import { createContext, useContext } from 'react'
import { LOAD } from '../utils/directions.js'

// Which way projects go in this view, so the buttons and windows both views
// share know what to say and what to call. See utils/directions.js.
export const DirectionContext = createContext(LOAD)

export const useDirection = () => useContext(DirectionContext)
