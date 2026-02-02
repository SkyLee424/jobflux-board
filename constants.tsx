
import React from 'react';

export const COLORS = {
  primary: '#000000',
  secondary: '#FFFFFF',
  accent: '#3B82F6',
  background: '#FAFAFA',
  darkBackground: '#0A0A0A',
};

export const RADAR_KEYS = [
  { 
    key: 'technicalDepth', 
    label: 'Technical Depth',
    subMetrics: ['theory', 'stack', 'architecture', 'frontier', 'selection']
  },
  { 
    key: 'logicalReasoning', 
    label: 'Logical Reasoning',
    subMetrics: ['analysis', 'rigor', 'structured', 'critical', 'abstraction']
  },
  { 
    key: 'communication', 
    label: 'Communication',
    subMetrics: ['understanding', 'fluency', 'empathy', 'terminology', 'compression']
  },
  { 
    key: 'practicalExperience', 
    label: 'Practical Experience',
    subMetrics: ['design', 'optimization', 'troubleshooting', 'standards', 'review']
  },
  { 
    key: 'professionalism', 
    label: 'Professionalism',
    subMetrics: ['resilience', 'motivation', 'ethics', 'orientation', 'selfAwareness']
  },
];
