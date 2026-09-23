export const password = (value, helpers) => {
  if (value.length < 8)
    return helpers.message("password must be at least 8 characters");

  return value;
};

export const passwordChange = (value, helpers) => {
  if (value === helpers.state.ancestors[0].oldPassword)
    return helpers.message("newPassword must be different from oldPassword");

  return value;
};
