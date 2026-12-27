import React from 'react'
import AppScreen from './AppScreen'
import { GameProvider } from '../context/GameContext'
import { WebSocketProvider } from '../context/WebSocketContext'
import '../choreography/device.js' // what the device can do, judged apart from the holograms

/*
 * The whole game, loaded only when it is opened (App.jsx): the menu, the matches and all they bring.
 * The portal and the login pages never download it.
 */
export default function GameRoot(props) {
  return (
    <WebSocketProvider>
      <GameProvider>
        <AppScreen {...props} />
      </GameProvider>
    </WebSocketProvider>
  )
}
