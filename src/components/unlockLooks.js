// Wording and layout of each game's password dialog (components/UnlockDialog.jsx).

/** The wording of each game's password dialog. */
export const UNLOCK_LOOKS = {
  bingo: {
    titleId: 'pwTitle',
    label: "Enter your team's password to stamp tiles for them.",
    button: 'Unlock team',
    wrong: 'Wrong password. Try again.',
    selectOnWrong: true,
    autoComplete: 'off',
    row: 'row',
  },
  race: {
    label: 'Enter the password to race as this player.',
    button: 'Unlock',
    wrong: "That password isn't right.",
    errorStyle: { color: '#ff8a7a', minHeight: '1.2em' },
    rowStyle: { justifyContent: 'flex-end' },
  },
  bil: {
    label: 'Enter your password to take the hot seat.',
    button: 'Continue',
    wrong: "That password isn't right.",
    errorStyle: { color: '#ff8a7a', minHeight: '1.2em' },
    row: 'row',
  },
}
