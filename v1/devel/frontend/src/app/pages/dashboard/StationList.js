import React from 'react'
import { useQueries } from '@tanstack/react-query'
import { Outlet, useNavigate } from 'react-router-dom'
import { apiService } from 'services'
import { StationMap, STATUS_LEGEND } from './StationMap'
import { print } from 'support/helpers'
import { RetiredStations } from 'support/assets/retiredstations'

import {
    Box,
    Container,
    createStyles,
    Group,
    LoadingOverlay,
    Paper,
    Table,
    Tabs,
    Text,
    Title,
} from '@mantine/core'

const MAP_CONFIG = {
    conus: {
        //center: [-98, 39],
        //scale: 700,
        center: [0,40],
        scale: 1000,
        showStates: true,
        projection: 'geoAlbers',
    },
    south_america: {
        center: [-65, -25],
        scale: 550,
        showStates: false,
        projection: 'geoMercator',
    },
}

const DEFAULT_MAP_CONFIG = {
    center: [-80, 10],
    scale: 350,
    showStates: false,
    projection: 'geoMercator',
}

const useStyles = createStyles((theme) => {

    return {
        wrapper: {
            height: '100%',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: '1fr',
            gridTemplateAreas: "'sites' 'map'",
            columnGap: '1em',

            [ theme.fn.smallerThan('sm')]: {
                gridTemplateColumns: '1fr',
                gridTemplateRows: 'auto 1fr',
                gridTemplateAreas: "'map' 'sites'",
                rowGap: '1em'
            }
        },

        sites: {
            gridArea: 'sites',
            overflow: 'auto',
        },

        thead: {
            position: 'sticky',
            top: 0,
            background: theme.colors.gray[3] 
        },

        row: {
            gridArea: 'map',
            cursor: 'pointer'
        }
    }
})

const Heartbeat = ({jsdate, status}) => {

    let msg = '--'
    let color = 'gray.7' 

    if (status === 'retired') {
        msg = 'Retired'
    } else if (status === 'pending') {
        msg = 'Pending'
    } else if (print.not_set(jsdate)) {
        msg = 'Unknown'
    } else {
        const minutes = 60
        const hour = 60*minutes
        const elapsed = (Date.now() - jsdate.getTime())/1000
        if (elapsed > hour) {
            color = 'red.9'
        } else if (elapsed > 10*minutes) {
            color = 'yellow.8'
        }
        msg = <> 
              {print.as_moment(jsdate, 'YYYY-MM-DD')}
              <br /> 
              {print.as_moment(jsdate, 'HH:mm')} UTC
              <br /> 
              {print.capitalize(print.as_fromnow(jsdate))}
              </>
    }

    return (
        <Text align="right" size={11} color={color}>
          {msg}
        </Text>
    )
}

const StationList = () => {

    const navigate = useNavigate()
    const { classes } = useStyles()
    const [ hoverStation, setHoverStation ] = React.useState(undefined)
    const [ regionTab, setRegionTab ] = React.useState(null)

    const refetchInterval = 60*1000     // 60 seconds

    const results = useQueries({
        queries: [
            { 
                queryKey: ['stations'], 
                queryFn: apiService.getStations,
                refetchInterval: refetchInterval
            },
            { 
                queryKey: ['meshnodes'], 
                queryFn: apiService.getMeshNodes, 
                refetchInterval: refetchInterval
            },
            { 
                queryKey: ['cameras'], 
                queryFn: apiService.getCameras, 
                refetchInterval: refetchInterval
            },
            { 
                queryKey: ['projects'], 
                queryFn: apiService.getProjects,
                refetchInterval: refetchInterval
            }
        ]
    })

    if (results.some(query => query.isLoading)) {
        return <LoadingOverlay visible={true} />
    }

    if (results.some(query => query.isError)) {
        // Show first error message
        const badQuery = results.filter(query => query.isError)[0]
        return (
            <Container>
                <Title>Problem Detected</Title>
                <Text>{badQuery.error.message}</Text> 
            </Container>
        )
    }

    const stations = results[0].data.stations
    const cameras = results[2].data.cameras
    const projects = results[3].data.projects
    const activeTab = regionTab || projects[0]?.name
    const retirednodes = RetiredStations.reduce((a,v) => ({...a, [v.name]: v}), {})

    const stationnodes = results[1].data.meshnodes.filter(
        node => stations.some(station => station.name === node.name)
        )

    const meshnodes = stationnodes.reduce(
        (a,v) => ({...a, [v.name]: v}),
        retirednodes)

    const getRegionSites = (projectName) => {
        return stations
            .filter(station => station.project === projectName)
            .reduce((acc, station) => {
                if (meshnodes[station.name]) {
                    acc[station.name] = {
                        ...meshnodes[station.name],
                        status: station.status,
                    }
                }
                return acc
            }, {})
    }

    const projectTabs = projects.map((project) => (
        <Tabs.Tab key={project.id} value={project.name}>
            {project.label}
        </Tabs.Tab>
    ))

    const projectPanels = projects.map((project) => {
        const config = MAP_CONFIG[project.name] || DEFAULT_MAP_CONFIG
        const projectSites = getRegionSites(project.name)

        return (
            <Tabs.Panel key={project.name} value={project.name}> 
                <StationMap 
                    sites={projectSites} 
                    active={hoverStation}
                    setActive={setHoverStation}
                    showStates={config.showStates}
                    projection={config.projection}
                    center={config.center}
                    scale={config.scale}
                />
            </Tabs.Panel>
        )
    })

    const rows = stations.map((station) => {

        const showDetails = () => navigate(station.name)
        const lat = meshnodes[station.name]?.latitude
        const lon = meshnodes[station.name]?.longitude
        const heartbeat = meshnodes[station.name]?.checked_on
        const status = station.status

        const cameraNames = 
                    cameras
                    .filter(camera => camera.station === station.name)
                    .map(camera => 
                        <Text key={camera.instrument}
                              align="right"
                              color="gray.7"
                        >
                          {camera.label}
                        </Text>
                    )

        return (
            <tr key={station.id} 
                onClick={showDetails} 
                onMouseEnter={() => {
                    setHoverStation(station.name)
                    if (station.project) setRegionTab(station.project)
                }}
                onMouseLeave={() => setHoverStation(undefined)}
                className={classes.row}
            >
              <td>
                <Text weight={700} size="sm">
                  {station.name.toUpperCase()}
                </Text>
                <Text color="gray.7">
                  {station.label}
                </Text>
                <Text color="gray.7"> 
                  {print.as_latitude_deg(lat)}
                  {", "} 
                  {print.as_longitude_deg(lon)}
                 </Text>
              </td>
              <td>
                {cameraNames}
              </td>
              <td>
                <Heartbeat jsdate={heartbeat} status={status} />
              </td>
            </tr>
        )
    })

    return (
        <Box className={classes.wrapper}>
          <Paper withBorder className={classes.sites}>
            <Table highlightOnHover verticalSpacing="5" fontSize="xs">
              <thead className={classes.thead}>
                <tr>
                  <th>Site</th>
                  <th style={{textAlign: 'right'}}>Instruments</th>
                  <th style={{textAlign: 'right'}}>Heartbeat</th>
                </tr>
              </thead>
              <tbody>{rows}</tbody>
            </Table>
          </Paper>
          
          <Box className={classes.map}>
            <Tabs value={activeTab} onTabChange={setRegionTab} variant="pills">
              <Tabs.List position="center" mb="xs">
                {projectTabs}
              </Tabs.List>
              <Group position="center" spacing="md" mb="xs">
                {STATUS_LEGEND.map((item) => (
                  <Group key={item.label} spacing={6} noWrap>
                    <Box
                      sx={(theme) => ({
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: theme.fn.themeColor(item.fill),
                        border: `1px solid ${theme.fn.themeColor(item.stroke)}`,
                        flexShrink: 0,
                      })}
                    />
                    <Text size="xs" color="gray.7">
                      {item.label}
                    </Text>
                  </Group>
                ))}
              </Group>
              {projectPanels}
            </Tabs>
          </Box>

          <Outlet />
        </Box>
    )
}

export { StationList }
