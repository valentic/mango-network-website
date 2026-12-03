import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ComposableMap, Geographies, Geography, Marker } from 'react-simple-maps'

import US_STATES_URL from 'support/assets/states-10m.json'
import WORLD_URL from 'support/assets/countries-110m.json'

import {
    useMantineTheme,
    createStyles
} from '@mantine/core'

const useStyles = createStyles((theme) => {
    return {
        marker: {
            fontSize: "10px",
            cursor: 'pointer'
        }
    }
})

const StationMap = ({sites, active, setActive}) => {

    const theme = useMantineTheme()
    const navigate = useNavigate()
    const { classes } = useStyles()
    const minute = 60
    const hour = 60*minute

    const markers = Object.values(sites).map(site => {

        const coord = [site.longitude, site.latitude]
        /*const size = site.name === active ? 8 : 6*/
        const size = site.name === active ? 6 : 4 

        let fill=theme.colors.gray[5]
        let stroke = theme.colors.gray[8]

        if (site.status === 'pending') {
            fill = theme.colors.gray[5]
            stroke = theme.colors.gray[8]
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
              <circle r={size} fill={fill} stroke={stroke} strokeWidth={0.75}/>
              { site.name === active? 
                <circle r={40} stroke={stroke} strokeWidth={3} fill="none"/> 
                : null 
              }
              <text textAnchor="middle" fill="black" dy={15}> 
                { site.name.toUpperCase() }
              </text>
            </Marker>
        )
    })

          /*projection='geoAlbersUsa'*/

    return (
        <ComposableMap
          projection='geoMercator'
          projectionConfig={{
            center: [-80, 10],
            scale: 350,
        }}
        >
          <Geographies geography={WORLD_URL}>
            {({ geographies }) => 
              geographies.map((geo) => (
                <Geography 
                    key={geo.rsmKey} 
                    geography={geo} 
                    fill={theme.colors.gray[3]}
                    stroke={theme.white}
                />
              ))
            }
          </Geographies>

          <Geographies geography={US_STATES_URL}>
            {({ geographies }) => 
              geographies.map((geo) => (
                <Geography 
                    key={geo.rsmKey} 
                    geography={geo} 
                    fill={theme.colors.gray[3]}
                    stroke={theme.white}
                />
              ))
            }
          </Geographies>

          { markers } 

        </ComposableMap>
    )
}

export { StationMap }
