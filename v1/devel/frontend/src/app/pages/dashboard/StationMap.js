import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ComposableMap, Geographies, Geography, Marker } from 'react-simple-maps'

import US_STATES_URL from 'support/assets/states-10m.json'
import WORLD_URL from 'support/assets/countries-110m.json'

import {
    useMantineTheme,
    createStyles
} from '@mantine/core'

const STATUS_LEGEND = [
    { label: 'Active (< 10m)', fill: 'green.6', stroke: 'green.9' },
    { label: 'Delayed (10m–1h)', fill: 'yellow.6', stroke: 'yellow.9' },
    { label: 'Offline (> 1h)', fill: 'red.6', stroke: 'red.9' },
    { label: 'Pending', fill: 'blue.5', stroke: 'blue.8' },
    { label: 'Retired', fill: 'gray.5', stroke: 'gray.8' },
]

const useStyles = createStyles((theme) => {
    return {
        marker: {
            fontSize: "12px",
            cursor: 'pointer'
        },
        geography: {
            outline: 'none',
            '&:focus': {
                outline: 'none'
            }
        }
    }
})

const StationMap = ({
    sites, 
    active, 
    setActive,
    projection = 'geoMercator',
    showStates = false,
    center = [-98, 39],
    scale = 700
}) => {

    const theme = useMantineTheme()
    const navigate = useNavigate()
    const { classes } = useStyles()
    const minute = 60
    const hour = 60*minute

    const markers = Object.values(sites).map(site => {

        const coord = [site.longitude, site.latitude]
        const size = site.name === active ? 8 : 6

        let fill=theme.colors.gray[5]
        let stroke = theme.colors.gray[8]

        if (site.status === 'retired') {
            fill = theme.colors.gray[5]
            stroke = theme.colors.gray[8]
        } else if (site.status === 'pending') {
            fill = theme.colors.blue[5]
            stroke = theme.colors.blue[8]
        } else if (site.checked_on) {
            const elapsed = (Date.now() - site.checked_on.getTime())/1000
            if (elapsed > hour) {
                fill = theme.colors.red[6]
                stroke = theme.colors.red[9]
            } else if (elapsed > 10*minute) {
                fill = theme.colors.yellow[6]
                stroke = theme.colors.yellow[9]
            } else {
                fill = theme.colors.green[6]
                stroke = theme.colors.green[9]
            }
        } 

        return (
            <Marker 
                coordinates={coord} 
                key={site.name} 
                onClick={() => navigate(site.name)} 
                onMouseEnter={() => setActive(site.name)}
                onMouseLeave={() => setActive(undefined)}
                className={classes.marker}
            >
              <circle r={size} fill={fill} stroke={stroke} strokeWidth={1}/>
              { site.name === active? 
                <circle r={40} stroke={stroke} strokeWidth={3} fill="none"/> 
                : null 
              }
              <text textAnchor="middle" fill="black" dy={25}> 
                { site.name.toUpperCase() }
              </text>
            </Marker>
        )
    })

    return (
        <ComposableMap
          projection={projection}
          projectionConfig={{
            center,
            scale,
        }}
        >
          <Geographies geography={WORLD_URL}>
            {({ geographies }) => 
              geographies.map((geo) => (
                <Geography 
                    className={classes.geography}
                    key={geo.rsmKey} 
                    geography={geo} 
                    fill={theme.colors.gray[3]}
                    stroke={theme.white}
                />
              ))
            }
          </Geographies>

          {showStates && (
            <Geographies geography={US_STATES_URL}>
              {({ geographies }) => 
                geographies.map((geo) => (
                  <Geography 
                    className={classes.geography}
                    key={geo.rsmKey} 
                    geography={geo} 
                    fill={theme.colors.gray[3]}
                    stroke={theme.white}
                  />
                ))
              }
            </Geographies>
        )}

        { markers } 

        </ComposableMap>
    )
}

export { StationMap, STATUS_LEGEND }
