import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import QuickActions from '../components/QuickActions/QuickActions';

describe('QuickActions Component', () => {
  it('renders all quick action buttons', () => {
    const handleAction = vi.fn();
    render(<QuickActions onAction={handleAction} loading={false} />);
    
    expect(screen.getByRole('button', { name: /Emergency Exit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Find Restroom/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Find Food/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /First Aid/i })).toBeInTheDocument();
  });

  it('calls onAction with correct type when clicked', () => {
    const handleAction = vi.fn();
    render(<QuickActions onAction={handleAction} loading={false} />);
    
    fireEvent.click(screen.getByRole('button', { name: /Emergency Exit/i }));
    expect(handleAction).toHaveBeenCalledWith('emergency');

    fireEvent.click(screen.getByRole('button', { name: /Find Restroom/i }));
    expect(handleAction).toHaveBeenCalledWith('restroom');
  });

  it('disables all buttons when loading is true', () => {
    const handleAction = vi.fn();
    render(<QuickActions onAction={handleAction} loading={true} />);
    
    const buttons = screen.getAllByRole('button');
    buttons.forEach(button => {
      expect(button).toBeDisabled();
    });
  });
});
