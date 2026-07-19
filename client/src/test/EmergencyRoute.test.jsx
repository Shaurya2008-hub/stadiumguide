import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import RouteAssistant from '../components/RouteAssistant/RouteAssistant';

describe('RouteAssistant - Emergency Mode', () => {
  it('applies emergency styling when isEmergency is true', () => {
    const emergencyPlan = {
      isEmergency: true,
      urgencyFlag: 'high',
      route: ['Exit immediately'],
    };

    const { container } = render(
      <RouteAssistant routePlan={emergencyPlan} loading={false} error={null} />
    );
    
    // Check for the emergency class
    const section = container.querySelector('section');
    expect(section.className).toMatch(/emergencyPanel/);
    
    // Check for emergency title and icon
    expect(screen.getByText('Emergency Route')).toBeInTheDocument();
    expect(screen.getByText('🚨')).toBeInTheDocument();
  });

  it('does not apply emergency styling when isEmergency is false', () => {
    const normalPlan = {
      urgencyFlag: 'medium',
      route: ['Walk down hall'],
    };

    const { container } = render(
      <RouteAssistant routePlan={normalPlan} loading={false} error={null} />
    );
    
    const section = container.querySelector('section');
    expect(section.className).not.toMatch(/emergencyPanel/);
    
    expect(screen.getByText('Route Assistant')).toBeInTheDocument();
    expect(screen.getByText('🤖')).toBeInTheDocument();
  });
});
