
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

export const MOCK_HISTORY = [
  { date: '2024-05-01', score: 72 },
  { date: '2024-05-15', score: 78 },
  { date: '2024-06-01', score: 85 },
  { date: '2024-06-12', score: 82 },
  { date: '2024-06-25', score: 91 },
];
