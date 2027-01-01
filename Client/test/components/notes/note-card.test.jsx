import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NoteCard from '../../../src/components/notes/NoteCard';

describe('note card actions', () => {
  it('keeps favorite and pin actions separate', async () => {
    const user = userEvent.setup();
    const onToggleFavorite = jest.fn();
    const onTogglePin = jest.fn();

    render(
      <NoteCard
        note={{
          _id: 'note-1',
          title: 'Project note',
          content: '<p>Planning</p>',
          status: 'active',
          isFavorite: false,
          isPinned: false,
          tags: [],
        }}
        onToggleFavorite={onToggleFavorite}
        onTogglePin={onTogglePin}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add to favorites' }));
    await user.click(screen.getByRole('button', { name: 'Pin note' }));

    expect(onToggleFavorite).toHaveBeenCalledWith('note-1');
    expect(onTogglePin).toHaveBeenCalledWith('note-1');
  });
});
