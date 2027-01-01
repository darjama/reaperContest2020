import { combineReducers } from 'redux';
import { TICK } from '../redux/date/dateTypes';

const noteReducer = function (state = {}, action) {
  switch (action.type) {
    case 'EDIT_NOTE':
      return { ...state, ...action.payload };
    case 'CLEAR_NOTES':
      return {};
    default:
      return state;
  }
};

const contestDetailReducer = function (state = {}, action) {
  switch (action.type) {
    case 'UPDATE_DETAILS':
      return action.payload;
    default:
      return state;
  }
};

const initVote = {};

const voteReducer = function (state = initVote, action) {
  switch (action.type) {
    case 'ADD_VOTE':
      let [stars, mixnum] = action.payload;
      let votes = Object.assign({}, state);
      votes[mixnum] = stars;
      let localVotes = JSON.stringify(votes);
      localStorage.setItem('votes', localVotes);
      return votes;
    case 'CLEAR_VOTES':
      return initVote;
    default:
      return state;
  }
};

const entriesDetailReducer = function (state = [], action) {
  switch (action.type) {
    case 'UPDATE_ENTRIES':
      return action.payload;
    default:
      return state;
  }
};

// Timestamp of the last detected date/phase change. Components that gate
// page availability on the contest phase subscribe to this so they
// re-evaluate `new Date()` based checks when the date changes.
const nowReducer = function (state = Date.now(), action) {
  switch (action.type) {
    case TICK:
      return action.payload;
    default:
      return state;
  }
};

export default combineReducers({
  noteReducer,
  contestDetailReducer,
  entriesDetailReducer,
  voteReducer,
  nowReducer,
});
