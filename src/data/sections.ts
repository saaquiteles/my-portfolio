import records from './sections.json'

type Entry = { label?: string; heading: string; body: string; links?: { label: string; url: string }[] }

export interface Section {
  id: string
  title: string
  object: string
  icon: string
  hitBoxPercent: { left: number; top: number; width: number; height: number }
  labelTipPercent: { x: number; y: number }
  intro?: string
  entries: Entry[]
}

export const sections: Section[] = records
