using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using Spixi;
using SPIXI.Meta;
using System;

namespace SPIXI
{
    partial class StreamProcessor
    {
        /* A message without an endpoint comes from the push server (OfflinePushMessages). Core takes it off the server as soon as this returns, also when Core itself dropped it
         * because the node stops; after a throw the message stays there for the next fetch. So this throws when the run of the node that fetched it cannot take it: before
         * the work, and after it, because the stop can come in between. While the app is not in front (left, or started by a push) the system can end it at any moment: a chat message is on disk first. */
        public override ReceiveDataResponse? receiveData(byte[] bytes, RemoteEndpoint endpoint, bool fireLocalNotification = true, bool alert = true)
        {
            if (endpoint != null)
            {
                return receive(bytes, endpoint, fireLocalNotification, alert);
            }
            keepOnServerWhenStopped();
            ReceiveDataResponse? rdr = receive(bytes, endpoint, fireLocalNotification, alert);
            if (!App.isInForeground)
            {
                CoreMessageWriter.writeArrivalsNow();
            }
            keepOnServerWhenStopped();
            return rdr;
        }

        /** Does Core work on a message now? The conditions of CoreStreamProcessor.receiveData. */
        internal bool takesMessages { get { return running && IxianHandler.status != NodeStatus.stopping && IxianHandler.status != NodeStatus.stopped; } }

        private void keepOnServerWhenStopped()
        {
            if (!takesMessages || !Node.fetchIsOfThisRun)
            {
                throw new OperationCanceledException("the node stops: the message stays on the push server");
            }
        }
    }
}
