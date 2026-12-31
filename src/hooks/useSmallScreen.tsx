import { useMediaQuery } from '@mui/material'

const useSmallScreen = (): boolean => useMediaQuery('(max-width:599.95px), (max-height:599.95px)')

export default useSmallScreen
